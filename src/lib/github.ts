import crypto from "crypto";
import { GithubEventType } from "@prisma/client";
import { prisma } from "./prisma";

export function verifyGithubSignature(
  rawBody: string,
  signatureHeader: string | null,
): boolean {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const expected = `sha256=${crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex")}`;

  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

async function resolveUserIdByGithubLogin(
  login?: string | null,
  email?: string | null,
): Promise<string | null> {
  if (login) {
    const byLogin = await prisma.user.findUnique({
      where: { githubUsername: login.trim().toLowerCase() },
      select: { id: true },
    });
    if (byLogin) return byLogin.id;
  }

  if (email) {
    const byEmail = await prisma.user.findFirst({
      where: { email: { equals: email.trim(), mode: "insensitive" } },
      select: { id: true },
    });
    if (byEmail) return byEmail.id;
  }

  return null;
}

interface UpsertEventInput {
  teamId: string;
  repoFullName: string;
  eventType: GithubEventType;
  externalId: string;
  title: string;
  url: string;
  authorLogin?: string | null;
  authorEmail?: string | null;
  occurredAt: Date;
}

async function upsertGithubEvent(input: UpsertEventInput) {
  const userId = await resolveUserIdByGithubLogin(
    input.authorLogin,
    input.authorEmail,
  );

  await prisma.githubEvent.upsert({
    where: {
      repoFullName_eventType_externalId: {
        repoFullName: input.repoFullName.toLowerCase(),
        eventType: input.eventType,
        externalId: input.externalId,
      },
    },
    update: {
      title: input.title,
      url: input.url,
      authorLogin: input.authorLogin?.toLowerCase() ?? null,
      userId,
      occurredAt: input.occurredAt,
    },
    create: {
      teamId: input.teamId,
      userId,
      repoFullName: input.repoFullName.toLowerCase(),
      eventType: input.eventType,
      externalId: input.externalId,
      title: input.title,
      url: input.url,
      authorLogin: input.authorLogin?.toLowerCase() ?? null,
      occurredAt: input.occurredAt,
    },
  });
}

export async function ingestWebhookPayload(
  eventName: string,
  payload: Record<string, unknown>,
): Promise<{ processed: number; ignored?: string }> {
  const repoObj = payload.repository as { full_name?: string } | undefined;
  const repoFullName = repoObj?.full_name?.trim().toLowerCase();

  if (!repoFullName) {
    return { processed: 0, ignored: "repository.full_name yok" };
  }

  const team = await prisma.team.findFirst({
    where: {
      githubRepo: { equals: repoFullName, mode: "insensitive" },
    },
  });

  if (!team) {
    return { processed: 0, ignored: `Takım eşleşmesi yok: ${repoFullName}` };
  }

  let processed = 0;

  if (eventName === "push") {
    const commits = (payload.commits as Array<Record<string, unknown>>) ?? [];
    const sender = payload.sender as { login?: string } | undefined;

    for (const c of commits) {
      const sha = String(c.id ?? "");
      if (!sha) continue;
      const author = c.author as
        | { username?: string; email?: string; name?: string }
        | undefined;
      const firstLine = String(c.message ?? "Commit").split("\n")[0].slice(0, 200);
      const url = String(c.url ?? `https://github.com/${repoFullName}/commit/${sha}`);
      const ts = c.timestamp ? new Date(String(c.timestamp)) : new Date();

      await upsertGithubEvent({
        teamId: team.id,
        repoFullName,
        eventType: GithubEventType.COMMIT,
        externalId: sha,
        title: firstLine,
        url,
        authorLogin: author?.username ?? sender?.login ?? null,
        authorEmail: author?.email ?? null,
        occurredAt: ts,
      });
      processed += 1;
    }
  } else if (eventName === "pull_request") {
    const pr = payload.pull_request as Record<string, unknown> | undefined;
    if (pr && pr.number) {
      const user = pr.user as { login?: string } | undefined;
      const action = String(payload.action ?? "updated");
      const merged = Boolean(pr.merged);
      const stateLabel = merged ? "merged" : String(pr.state ?? action);

      await upsertGithubEvent({
        teamId: team.id,
        repoFullName,
        eventType: GithubEventType.PR,
        externalId: String(pr.number),
        title: `#${pr.number} [${stateLabel}] ${String(pr.title ?? "Pull Request").slice(0, 180)}`,
        url: String(pr.html_url ?? `https://github.com/${repoFullName}/pull/${pr.number}`),
        authorLogin: user?.login ?? null,
        occurredAt: new Date(String(pr.updated_at ?? pr.created_at ?? new Date().toISOString())),
      });
      processed += 1;
    }
  } else if (eventName === "issues") {
    const issue = payload.issue as Record<string, unknown> | undefined;
    if (issue && issue.number) {
      const user = issue.user as { login?: string } | undefined;
      const stateLabel = String(issue.state ?? payload.action ?? "open");

      await upsertGithubEvent({
        teamId: team.id,
        repoFullName,
        eventType: GithubEventType.ISSUE,
        externalId: String(issue.number),
        title: `#${issue.number} [${stateLabel}] ${String(issue.title ?? "Issue").slice(0, 180)}`,
        url: String(issue.html_url ?? `https://github.com/${repoFullName}/issues/${issue.number}`),
        authorLogin: user?.login ?? null,
        occurredAt: new Date(String(issue.updated_at ?? issue.created_at ?? new Date().toISOString())),
      });
      processed += 1;
    }
  }

  return { processed };
}

/**
 * Tek bir takım reposunu GitHub REST API üzerinden son 14 günlük hareketler için senkronize eder.
 * Webhook kesintisi yaşansa bile veriyi eksiksiz tamamlar.
 */
export async function syncTeamGithubRepo(teamId: string): Promise<{
  teamName: string;
  repo: string;
  synced: number;
  error?: string;
}> {
  const team = await prisma.team.findUnique({ where: { id: teamId } });
  if (!team || !team.githubRepo) {
    return {
      teamName: team?.name ?? teamId,
      repo: "",
      synced: 0,
      error: "Takıma bağlı GitHub reposu yok.",
    };
  }

  const repoFullName = team.githubRepo.trim().toLowerCase();
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "happy-15x-tracker",
  };
  if (process.env.GITHUB_SYNC_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_SYNC_TOKEN}`;
  }

  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  let synced = 0;

  try {
    // 1. Commits
    const commitsRes = await fetch(
      `https://api.github.com/repos/${repoFullName}/commits?since=${encodeURIComponent(since)}&per_page=30`,
      { headers, cache: "no-store" },
    );

    if (!commitsRes.ok) {
      return {
        teamName: team.name,
        repo: repoFullName,
        synced: 0,
        error: `GitHub API hata verdi (${commitsRes.status}). Private repo ise GITHUB_SYNC_TOKEN tanımlanmalı.`,
      };
    }

    const commits = (await commitsRes.json()) as Array<Record<string, unknown>>;
    for (const item of commits) {
      const sha = String(item.sha ?? "");
      if (!sha) continue;
      const commitObj = item.commit as {
        message?: string;
        author?: { date?: string; email?: string };
      };
      const ghAuthor = item.author as { login?: string } | null;

      await upsertGithubEvent({
        teamId: team.id,
        repoFullName,
        eventType: GithubEventType.COMMIT,
        externalId: sha,
        title: String(commitObj?.message ?? "Commit").split("\n")[0].slice(0, 200),
        url: String(item.html_url ?? `https://github.com/${repoFullName}/commit/${sha}`),
        authorLogin: ghAuthor?.login ?? null,
        authorEmail: commitObj?.author?.email ?? null,
        occurredAt: new Date(commitObj?.author?.date ?? new Date().toISOString()),
      });
      synced += 1;
    }

    // 2. Pull Requests
    const prsRes = await fetch(
      `https://api.github.com/repos/${repoFullName}/pulls?state=all&sort=updated&direction=desc&per_page=20`,
      { headers, cache: "no-store" },
    );
    if (prsRes.ok) {
      const prs = (await prsRes.json()) as Array<Record<string, unknown>>;
      for (const pr of prs) {
        const num = pr.number;
        if (!num) continue;
        const user = pr.user as { login?: string } | null;
        const stateLabel = pr.merged_at ? "merged" : String(pr.state ?? "open");
        await upsertGithubEvent({
          teamId: team.id,
          repoFullName,
          eventType: GithubEventType.PR,
          externalId: String(num),
          title: `#${num} [${stateLabel}] ${String(pr.title ?? "Pull Request").slice(0, 180)}`,
          url: String(pr.html_url ?? `https://github.com/${repoFullName}/pull/${num}`),
          authorLogin: user?.login ?? null,
          occurredAt: new Date(String(pr.updated_at ?? pr.created_at ?? new Date().toISOString())),
        });
        synced += 1;
      }
    }

    // 3. Issues (PR olmayanlar)
    const issuesRes = await fetch(
      `https://api.github.com/repos/${repoFullName}/issues?state=all&sort=updated&direction=desc&per_page=20`,
      { headers, cache: "no-store" },
    );
    if (issuesRes.ok) {
      const issues = (await issuesRes.json()) as Array<Record<string, unknown>>;
      for (const issue of issues) {
        if (issue.pull_request) continue;
        const num = issue.number;
        if (!num) continue;
        const user = issue.user as { login?: string } | null;
        await upsertGithubEvent({
          teamId: team.id,
          repoFullName,
          eventType: GithubEventType.ISSUE,
          externalId: String(num),
          title: `#${num} [${String(issue.state ?? "open")}] ${String(issue.title ?? "Issue").slice(0, 180)}`,
          url: String(issue.html_url ?? `https://github.com/${repoFullName}/issues/${num}`),
          authorLogin: user?.login ?? null,
          occurredAt: new Date(String(issue.updated_at ?? issue.created_at ?? new Date().toISOString())),
        });
        synced += 1;
      }
    }

    return { teamName: team.name, repo: repoFullName, synced };
  } catch (error) {
    return {
      teamName: team.name,
      repo: repoFullName,
      synced,
      error: error instanceof Error ? error.message : "Bilinmeyen GitHub sync hatası",
    };
  }
}

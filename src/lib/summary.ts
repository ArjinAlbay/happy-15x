import { ProgressStatus, Role, UserStatus } from "@prisma/client";
import { getAppProfile } from "@/config/profile";
import { prisma } from "./prisma";
import { daysSince, formatWeekRangeTR, getWeekStart } from "./dates";
import { getUserDisplayName, getUserHandle } from "./user-handle";

export interface WeeklySummaryPayload {
  weekStart: string;
  weekLabel: string;
  generatedAt: string;
  totals: {
    participants: number;
    activeThisWeek: number;
    reportsSubmitted: number;
    reportsReviewed: number;
    teamsCount: number;
    githubEventsThisWeek: number;
    totalLearningItems: number;
  };
  participants: Array<{
    id: string;
    name: string;
    handle: string;
    githubUsername: string | null;
    status: string;
    statusNote: string | null;
    teamName: string | null;
    personalRepoUrl: string | null;
    completedLearningItems: number;
    totalLearningItems: number;
    reportsThisWeek: Array<{
      id: string;
      title: string;
      content: string;
      blockers: string | null;
      links: string[];
      status: string;
      createdAt: string;
    }>;
    githubEventsThisWeek: number;
    daysSinceLastActive: number | null;
  }>;
  teams: Array<{
    id: string;
    name: string;
    projectName: string;
    githubRepo: string | null;
    memberCount: number;
    eventsThisWeek: {
      commits: number;
      prs: number;
      issues: number;
      total: number;
    };
    lastActivityAt: string | null;
  }>;
  attentionSignals: {
    noReportThisWeek: string[];
    withBlockers: Array<{ participant: string; blocker: string }>;
    quietTeams: string[];
  };
}

export async function buildWeeklySummary(
  weekStartInput: Date = getWeekStart(),
): Promise<WeeklySummaryPayload> {
  const profile = getAppProfile();
  const githubSync = profile.features.githubSync;
  const weekStart = getWeekStart(weekStartInput);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

  const [participants, teams, totalLearningItems, reports, githubEvents] =
    await Promise.all([
      prisma.user.findMany({
        where: { role: Role.PARTICIPANT },
        include: {
          team: true,
          progress: {
            where: { status: ProgressStatus.COMPLETED },
            select: { itemId: true },
          },
        },
        orderBy: [
          { team: { name: "asc" } },
          { name: "asc" },
          { username: "asc" },
          { githubUsername: "asc" },
        ],
      }),
      prisma.team.findMany({
        include: {
          members: { select: { id: true } },
          ...(githubSync
            ? {
                githubEvents: {
                  orderBy: { occurredAt: "desc" as const },
                  take: 1,
                  select: { occurredAt: true },
                },
              }
            : {}),
        },
        orderBy: { name: "asc" },
      }),
      prisma.learningItem.count(),
      prisma.report.findMany({
        where: {
          weekStart: {
            gte: weekStart,
            lt: weekEnd,
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      githubSync
        ? prisma.githubEvent.findMany({
            where: {
              occurredAt: {
                gte: weekStart,
                lt: weekEnd,
              },
            },
          })
        : Promise.resolve([]),
    ]);

  const participantSummaries = participants.map((p) => {
    const userReports = reports.filter((r) => r.userId === p.id);
    const userEvents = githubSync
      ? githubEvents.filter((e) => e.userId === p.id)
      : [];
    const handle = getUserHandle(p);

    return {
      id: p.id,
      name: getUserDisplayName(p),
      handle,
      githubUsername: p.githubUsername,
      status: p.status,
      statusNote: p.statusNote,
      teamName: p.team?.name ?? null,
      personalRepoUrl: githubSync ? p.personalRepoUrl : null,
      completedLearningItems: p.progress.length,
      totalLearningItems,
      reportsThisWeek: userReports.map((r) => ({
        id: r.id,
        title: r.title,
        content: r.content,
        blockers: r.blockers,
        links: r.links,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      })),
      githubEventsThisWeek: userEvents.length,
      daysSinceLastActive: daysSince(p.lastActiveAt),
    };
  });

  const teamSummaries = teams.map((t) => {
    const teamEvents = githubSync
      ? githubEvents.filter((e) => e.teamId === t.id)
      : [];
    const commits = teamEvents.filter((e) => e.eventType === "COMMIT").length;
    const prs = teamEvents.filter((e) => e.eventType === "PR").length;
    const issues = teamEvents.filter((e) => e.eventType === "ISSUE").length;
    const lastTeamEvent =
      "githubEvents" in t && Array.isArray(t.githubEvents)
        ? (t.githubEvents[0] as { occurredAt: Date } | undefined)
        : undefined;

    return {
      id: t.id,
      name: t.name,
      projectName: t.projectName,
      githubRepo: githubSync ? t.githubRepo : null,
      memberCount: t.members.length,
      eventsThisWeek: {
        commits,
        prs,
        issues,
        total: teamEvents.length,
      },
      lastActivityAt: lastTeamEvent?.occurredAt.toISOString() ?? null,
    };
  });

  const noReportThisWeek = participantSummaries
    .filter(
      (p) =>
        p.status !== UserStatus.PAUSED &&
        p.reportsThisWeek.length === 0 &&
        !p.statusNote,
    )
    .map((p) => `@${p.handle}`);

  const withBlockers = participantSummaries.flatMap((p) =>
    p.reportsThisWeek
      .filter((r) => r.blockers && r.blockers.trim().length > 0)
      .map((r) => ({
        participant: `@${p.handle}`,
        blocker: r.blockers!.trim(),
      })),
  );

  const quietTeams = githubSync
    ? teamSummaries
        .filter((t) => t.githubRepo && t.eventsThisWeek.total === 0)
        .map((t) => t.name)
    : [];

  const activeThisWeek = participantSummaries.filter(
    (p) => p.reportsThisWeek.length > 0 || (githubSync && p.githubEventsThisWeek > 0),
  ).length;

  return {
    weekStart: weekStart.toISOString(),
    weekLabel: formatWeekRangeTR(weekStart),
    generatedAt: new Date().toISOString(),
    totals: {
      participants: participants.length,
      activeThisWeek,
      reportsSubmitted: reports.length,
      reportsReviewed: reports.filter((r) => r.status === "REVIEWED").length,
      teamsCount: teams.length,
      githubEventsThisWeek: githubEvents.length,
      totalLearningItems,
    },
    participants: participantSummaries,
    teams: teamSummaries,
    attentionSignals: {
      noReportThisWeek,
      withBlockers,
      quietTeams,
    },
  };
}

function buildDeterministicBriefing(summary: WeeklySummaryPayload): string {
  const profile = getAppProfile();
  const lines: string[] = [
    `## Haftalık Program Özeti (${summary.weekLabel})`,
    "",
    `- **Katılımcılar:** ${summary.totals.participants} kişi (${summary.totals.activeThisWeek} kişi bu hafta aktif)`,
    `- **Gönderilen raporlar:** ${summary.totals.reportsSubmitted} (${summary.totals.reportsReviewed} incelendi)`,
  ];

  if (profile.features.githubSync) {
    lines.push(
      `- **GitHub hareketi (happyhackingspace):** ${summary.totals.githubEventsThisWeek} olay`,
    );
  }
  lines.push("");

  if (summary.attentionSignals.withBlockers.length > 0) {
    lines.push("### Destek / Takıldığı Nokta Bildirenler");
    for (const item of summary.attentionSignals.withBlockers) {
      lines.push(`- **${item.participant}:** ${item.blocker}`);
    }
    lines.push("");
  }

  if (summary.attentionSignals.noReportThisWeek.length > 0) {
    lines.push("### Bu Hafta Henüz Rapor Girmeyenler");
    lines.push(`- ${summary.attentionSignals.noReportThisWeek.join(", ")}`);
    lines.push("");
  }

  if (profile.features.githubSync && summary.attentionSignals.quietTeams.length > 0) {
    lines.push("### Bu Hafta GitHub Hareketi Görünmeyen Takımlar");
    lines.push(`- ${summary.attentionSignals.quietTeams.join(", ")}`);
    lines.push("");
  }

  if (
    summary.attentionSignals.withBlockers.length === 0 &&
    summary.attentionSignals.noReportThisWeek.length === 0 &&
    summary.attentionSignals.quietTeams.length === 0
  ) {
    lines.push("Bu hafta dikkat çeken bir tıkanma veya sessizlik görünmüyor.");
  }

  return lines.join("\n");
}

export async function generateAndSaveAiBriefing(weekStartInput?: Date) {
  const profile = getAppProfile();
  const summary = await buildWeeklySummary(weekStartInput);
  const weekStart = new Date(summary.weekStart);

  const apiKey = process.env.AI_API_KEY;
  const baseUrl = (process.env.AI_API_BASE_URL ?? "https://api.openai.com/v1").replace(
    /\/$/,
    "",
  );
  const model = process.env.AI_MODEL ?? "gpt-4o-mini";

  let summaryMarkdown = "";
  let usedModel = "deterministic-summary";

  if (apiKey) {
    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          messages: [
            {
              role: "system",
              content: profile.copy.aiSystemPrompt,
            },
            {
              role: "user",
              content: JSON.stringify(summary),
            },
          ],
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) {
          summaryMarkdown = text;
          usedModel = model;
        }
      }
    } catch {
      // LLM erişilemezse deterministik özete düş
    }
  }

  if (!summaryMarkdown) {
    summaryMarkdown = buildDeterministicBriefing(summary);
  }

  const saved = await prisma.aiBriefing.create({
    data: {
      weekStart,
      summaryMarkdown,
      metricsJson: summary as unknown as object,
      model: usedModel,
    },
  });

  return saved;
}

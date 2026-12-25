import { PrismaClient, Role, TrackType, UserStatus } from "@prisma/client";
import curriculumData from "./curriculum-data.json";

const prisma = new PrismaClient();

async function main() {
  const gitTrack = await prisma.learningTrack.upsert({
    where: { id: "track_git_github" },
    update: {
      title: "Git & GitHub — Faz 1: Temel Seviye",
      description:
        "Git ve GitHub mantığını anlamak ve bireysel olarak basit bir proje üzerinde kullanabilmek. Tamamlanma kriteri: Kendi bilgisayarında bir projeyi Git ile takip edebilmek, değişiklikleri kaydetmek ve GitHub'a gönderebilmek.",
      order: 1,
    },
    create: {
      id: "track_git_github",
      type: TrackType.GIT_GITHUB,
      title: "Git & GitHub — Faz 1: Temel Seviye",
      description:
        "Git ve GitHub mantığını anlamak ve bireysel olarak basit bir proje üzerinde kullanabilmek. Tamamlanma kriteri: Kendi bilgisayarında bir projeyi Git ile takip edebilmek, değişiklikleri kaydetmek ve GitHub'a gönderebilmek.",
      order: 1,
    },
  });

  const pythonTrack = await prisma.learningTrack.upsert({
    where: { id: "track_python" },
    update: {
      title: "Python",
      description:
        "freeCodeCamp Python Programming Fundamentals eğitim adımları ve bireysel çalışmalar",
      order: 2,
    },
    create: {
      id: "track_python",
      type: TrackType.PYTHON,
      title: "Python",
      description:
        "freeCodeCamp Python Programming Fundamentals eğitim adımları ve bireysel çalışmalar",
      order: 2,
    },
  });

  const csTrack = await prisma.learningTrack.upsert({
    where: { id: "track_community_science" },
    update: {
      title: "Computer Science",
      description: "Computer Science: An Overview (Brookshear) kitap okuma adımları",
      order: 3,
    },
    create: {
      id: "track_community_science",
      type: TrackType.COMMUNITY_SCIENCE,
      title: "Computer Science",
      description: "Computer Science: An Overview (Brookshear) kitap okuma adımları",
      order: 3,
    },
  });

  for (const item of curriculumData.gitGithub) {
    await prisma.learningItem.upsert({
      where: { id: item.id },
      update: {
        groupTitle: item.groupTitle,
        title: item.title,
        resourceUrl: item.resourceUrl,
        order: item.order,
      },
      create: {
        id: item.id,
        trackId: gitTrack.id,
        groupTitle: item.groupTitle,
        title: item.title,
        resourceUrl: item.resourceUrl,
        order: item.order,
      },
    });
  }

  for (const item of curriculumData.python) {
    await prisma.learningItem.upsert({
      where: { id: item.id },
      update: {
        groupTitle: item.groupTitle,
        title: item.title,
        resourceUrl: item.resourceUrl,
        order: item.order,
      },
      create: {
        id: item.id,
        trackId: pythonTrack.id,
        groupTitle: item.groupTitle,
        title: item.title,
        resourceUrl: item.resourceUrl,
        order: item.order,
      },
    });
  }

  const validPythonIds = curriculumData.python.map((item) => item.id);
  await prisma.learningItem.deleteMany({
    where: {
      trackId: pythonTrack.id,
      id: { notIn: validPythonIds },
      progress: { none: {} },
    },
  });

  for (const item of curriculumData.computerScience) {
    await prisma.learningItem.upsert({
      where: { id: item.id },
      update: {
        groupTitle: item.groupTitle,
        title: item.title,
        resourceUrl: item.resourceUrl,
        order: item.order,
      },
      create: {
        id: item.id,
        trackId: csTrack.id,
        groupTitle: item.groupTitle,
        title: item.title,
        resourceUrl: item.resourceUrl,
        order: item.order,
      },
    });
  }

  const adminUsernames = (process.env.ADMIN_GITHUB_USERNAMES ?? "")
    .split(",")
    .map((u) => u.trim().toLowerCase())
    .filter(Boolean);

  for (const username of adminUsernames) {
    await prisma.user.upsert({
      where: { githubUsername: username },
      update: { role: Role.ADMIN },
      create: {
        githubUsername: username,
        role: Role.ADMIN,
        status: UserStatus.INVITED,
      },
    });
  }

  console.log(
    `happy-15x seed tamamlandı: ${curriculumData.gitGithub.length} Git/GitHub + ${curriculumData.python.length} Python + ${curriculumData.computerScience.length} Computer Science adımı.`,
  );
}

main()
  .catch((err) => {
    console.error("Seed hatası:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

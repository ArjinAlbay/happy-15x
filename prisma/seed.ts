import { PrismaClient, Role, TrackType, UserStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // 1. Temel eğitim parkurları (yalnızca yapısal başlıklar)
  await prisma.learningTrack.upsert({
    where: {
      type_title: {
        type: TrackType.PYTHON,
        title: "Python",
      },
    },
    update: {},
    create: {
      type: TrackType.PYTHON,
      title: "Python",
      description: "freeCodeCamp Python eğitim adımları ve bireysel çalışmalar",
      order: 1,
    },
  });

  await prisma.learningTrack.upsert({
    where: {
      type_title: {
        type: TrackType.COMMUNITY_SCIENCE,
        title: "Community Science",
      },
    },
    update: {},
    create: {
      type: TrackType.COMMUNITY_SCIENCE,
      title: "Community Science",
      description: "Kitap okuma adımları ve paylaşımları",
      order: 2,
    },
  });

  // 2. Ortam değişkeninde tanımlı admin GitHub kullanıcı adları varsa önceden ekle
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

  console.log("happy-15x seed tamamlandı.");
}

main()
  .catch((err) => {
    console.error("Seed hatası:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

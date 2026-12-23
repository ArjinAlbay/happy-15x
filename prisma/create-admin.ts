import { PrismaClient, Role, UserStatus } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

async function main() {
  const rawUsername = process.env.ADMIN_USERNAME ?? process.argv[2];
  const rawPassword = process.env.ADMIN_PASSWORD ?? process.argv[3];
  const rawName = process.env.ADMIN_NAME ?? process.argv[4];

  if (!rawUsername || !rawPassword) {
    console.error(
      "Kullanım: ADMIN_USERNAME=<kullanici> ADMIN_PASSWORD=<sifre> pnpm admin:create",
    );
    console.error("veya:    pnpm admin:create <kullanici> <sifre> [Ad Soyad]");
    process.exit(1);
  }

  const username = rawUsername.trim().toLowerCase().replace(/^@/, "");
  if (username.length < 3) {
    console.error("Kullanıcı adı en az 3 karakter olmalıdır.");
    process.exit(1);
  }
  if (rawPassword.length < 8) {
    console.error("Şifre en az 8 karakter olmalıdır.");
    process.exit(1);
  }

  const passwordHash = hashPassword(rawPassword);

  const user = await prisma.user.upsert({
    where: { username },
    update: {
      passwordHash,
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      ...(rawName ? { name: rawName.trim() } : {}),
    },
    create: {
      username,
      passwordHash,
      name: rawName?.trim() || username,
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
    },
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      status: true,
    },
  });

  console.log(
    `Admin hesabı hazır: @${user.username} (${user.name}) [${user.role}]`,
  );
}

main()
  .catch((err) => {
    console.error("Admin oluşturma hatası:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

// Seeds a demo admin account and a demo regular account for local testing
// and for the README screenshots. Not run automatically in production.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SEED_ACCOUNTS = [
  { email: "admin@example.com", password: "AdminPass123!", role: "ADMIN" as const },
  { email: "user@example.com", password: "UserPass123!", role: "USER" as const },
];

async function main() {
  for (const account of SEED_ACCOUNTS) {
    const passwordHash = await bcrypt.hash(account.password, 12);
    await prisma.user.upsert({
      where: { email: account.email },
      update: {},
      create: {
        email: account.email,
        passwordHash,
        role: account.role,
      },
    });
    console.log(`Seeded ${account.role} account: ${account.email} / ${account.password}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

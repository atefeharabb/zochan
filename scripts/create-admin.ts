/**
 * Creates (or resets the password of) a Super Admin without touching content.
 *
 *   ADMIN_EMAIL=you@company.com ADMIN_PASSWORD='…' ADMIN_NAME='Your Name' npm run admin:create
 *
 * The password is never written to disk, never printed and is hashed with bcrypt.
 * Prefer the browser-based /admin/setup screen the first time; this script exists
 * for servers where interactive setup is unavailable.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Administrator";

  if (!email || !password) {
    console.error("ADMIN_EMAIL and ADMIN_PASSWORD are required (as environment variables).");
    process.exit(1);
  }
  if (password.length < 12) {
    console.error("ADMIN_PASSWORD must be at least 12 characters.");
    process.exit(1);
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    console.error("ADMIN_PASSWORD must include upper case, lower case, a number and a symbol.");
    process.exit(1);
  }

  const role = await prisma.role.findUnique({ where: { key: "super_admin" } });
  if (!role) {
    console.error("Roles are missing. Run `npm run db:seed` first.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    await prisma.user.update({
      where: { email },
      data: { passwordHash, roleId: role.id, isActive: true, deletedAt: null },
    });
    await prisma.session.deleteMany({ where: { userId: existing.id } });
    console.log(`Password reset and Super Admin role granted to ${email}. Existing sessions were revoked.`);
  } else {
    await prisma.user.create({
      data: { email, name, roleId: role.id, passwordHash, isActive: true },
    });
    console.log(`Super Admin created: ${email}`);
  }
  console.log("Sign in at /admin/login — change nothing else; the password was not stored anywhere.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

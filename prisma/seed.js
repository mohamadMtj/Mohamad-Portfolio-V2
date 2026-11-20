import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/modules/auth/auth.crypto.js';

// Automatically load local .env file if available in Node 20+
if (typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile();
  } catch {
    // .env file might not exist or already be loaded in environment
  }
}

const prisma = new PrismaClient();

async function main() {
  console.log('[seed] Starting database seed...');

  // ── 1. Admin Seed Configuration ───────────────────────────────────────────
  const rawUsername = process.env.ADMIN_USERNAME;
  const rawEmail = process.env.ADMIN_EMAIL;
  const rawPassword = process.env.ADMIN_PASSWORD;

  if (!rawUsername || !rawEmail || !rawPassword) {
    throw new Error(
      '[seed] Missing required environment variables. ADMIN_USERNAME, ADMIN_EMAIL, and ADMIN_PASSWORD must all be defined.'
    );
  }

  const username = rawUsername.trim().toLowerCase();
  const email = rawEmail.trim().toLowerCase();
  const password = rawPassword; // Preserve whitespace verbatim

  if (username.length === 0 || email.length === 0 || password.length === 0) {
    throw new Error('[seed] Admin credentials cannot be empty strings.');
  }

  // Check existing accounts
  const [existingByUsername, existingByEmail] = await Promise.all([
    prisma.admin.findUnique({ where: { username } }),
    prisma.admin.findUnique({ where: { email } }),
  ]);

  if (existingByUsername && existingByEmail) {
    if (existingByUsername.id !== existingByEmail.id) {
      throw new Error(
        `[seed] Conflict: ADMIN_USERNAME (${username}) and ADMIN_EMAIL (${email}) belong to different Admin accounts.`
      );
    }
    console.log('[seed] Admin account already exists. Password will NOT be overwritten (idempotent).');
  } else if (existingByUsername || existingByEmail) {
    throw new Error(
      '[seed] Conflict: One of ADMIN_USERNAME or ADMIN_EMAIL matches an existing account, but the other does not.'
    );
  } else {
    // Neither exists: create initial SUPER_ADMIN
    const passwordHash = await hashPassword(password);
    await prisma.admin.create({
      data: {
        username,
        email,
        passwordHash,
        role: 'SUPER_ADMIN',
        isActive: true,
      },
    });
    console.log('[seed] Initial SUPER_ADMIN account created successfully.');
  }

  // ── 2. Languages Seed (Atomic Transaction for Partial Index) ──────────────
  await prisma.$transaction(async (tx) => {
    // Clear any existing default language flag to prevent unique index violation
    await tx.language.updateMany({
      where: { isDefault: true },
      data: { isDefault: false },
    });

    // Upsert Persian (fa) as sole default language
    await tx.language.upsert({
      where: { code: 'fa' },
      update: {
        name: 'فارسی',
        nativeName: 'فارسی',
        direction: 'rtl',
        isDefault: true,
        isEnabled: true,
        displayOrder: 1,
      },
      create: {
        code: 'fa',
        name: 'فارسی',
        nativeName: 'فارسی',
        direction: 'rtl',
        isDefault: true,
        isEnabled: true,
        displayOrder: 1,
      },
    });

    // Upsert English (en) as enabled non-default language
    await tx.language.upsert({
      where: { code: 'en' },
      update: {
        name: 'English',
        nativeName: 'English',
        direction: 'ltr',
        isDefault: false,
        isEnabled: true,
        displayOrder: 2,
      },
      create: {
        code: 'en',
        name: 'English',
        nativeName: 'English',
        direction: 'ltr',
        isDefault: false,
        isEnabled: true,
        displayOrder: 2,
      },
    });
  });

  console.log('[seed] Languages configured successfully (fa: default, en: secondary).');
  console.log('[seed] Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('[seed] Error executing seed:', e.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

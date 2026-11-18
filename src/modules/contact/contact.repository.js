import { prisma } from "@/lib/prisma";

/**
 * Contact Repository (Data Access Layer - Server Only)
 * Encapsulates all database operations for contact messages and internal notifications.
 */

/**
 * Persists a ContactMessage record and creates an associated Notification record
 * inside an atomic Prisma transaction.
 *
 * If either operation fails, both are rolled back.
 *
 * @param {Object} params
 * @param {string} params.name - Sender name
 * @param {string} params.email - Sender email
 * @param {string|null} [params.phone] - Optional phone number
 * @param {string|null} [params.subject] - Optional message subject
 * @param {string} params.message - Full message body
 * @param {string|null} [params.ipAddress] - Submitter IP address
 * @param {string|null} [params.userAgent] - Submitter user agent string (bounded)
 * @returns {Promise<{success: boolean, id: string, createdAt: Date}>}
 */
export async function createContactMessageWithNotification({
  name,
  email,
  phone = null,
  subject = null,
  message,
  ipAddress = null,
  userAgent = null,
}) {
  return prisma.$transaction(async (tx) => {
    // 1. Create ContactMessage record (Prisma applies status default: UNREAD)
    const contactMessage = await tx.contactMessage.create({
      data: {
        name,
        email,
        phone,
        subject,
        message,
        ipAddress,
        userAgent,
      },
      select: {
        id: true,
        createdAt: true,
      },
    });

    // 2. Create matching generic Notification record
    // Generic notification title and bounded summary (zero sensitive private message text)
    await tx.notification.create({
      data: {
        type: "CONTACT_MESSAGE",
        title: "پیام تماس جدید",
        message: `پیام جدید از طرف ${name} (${email}) دریافت شد.`,
        isRead: false,
      },
    });

    return {
      success: true,
      id: contactMessage.id,
      createdAt: contactMessage.createdAt,
    };
  });
}

/**
 * Counts submissions for an email within a recent time window.
 * Uses the email index for efficient lookups.
 *
 * @param {string} email - Normalized email address
 * @param {number} [windowMinutes=15] - Time window in minutes
 * @returns {Promise<number>}
 */
export async function countRecentSubmissionsByEmail(email, windowMinutes = 15) {
  if (!email || typeof email !== "string") return 0;

  const cutoff = new Date(Date.now() - windowMinutes * 60 * 1000);

  return prisma.contactMessage.count({
    where: {
      email: email.toLowerCase().trim(),
      createdAt: { gte: cutoff },
    },
  });
}

/**
 * Checks if an identical email + message submission exists within a short time window.
 *
 * @param {string} email - Normalized email address
 * @param {string} message - Normalized message text
 * @param {number} [windowMinutes=2] - Time window in minutes
 * @returns {Promise<boolean>}
 */
export async function hasDuplicateRecentSubmission(email, message, windowMinutes = 2) {
  if (!email || !message) return false;

  const cutoff = new Date(Date.now() - windowMinutes * 60 * 1000);

  const duplicate = await prisma.contactMessage.findFirst({
    where: {
      email: email.toLowerCase().trim(),
      message: message.trim(),
      createdAt: { gte: cutoff },
    },
    select: { id: true },
  });

  return Boolean(duplicate);
}

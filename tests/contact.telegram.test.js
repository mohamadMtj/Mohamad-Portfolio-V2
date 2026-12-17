import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Resolve Next.js "@/*" alias when running directly under Node test runner
const srcRoot = path.resolve(process.cwd(), "src");
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const targetPath = path.join(srcRoot, specifier.slice(2));
      const withExt = targetPath.endsWith(".js") ? targetPath : `${targetPath}.js`;
      return {
        shortCircuit: true,
        url: pathToFileURL(withExt).href,
      };
    }
    return nextResolve(specifier, context);
  },
});

const { sendContactTelegramNotification, formatContactTelegramMessage } = await import(
  "../src/lib/telegram.js"
);
const { submitContactMessage } = await import("../src/modules/contact/contact.service.js");

test("telegram - formats plain-text message with and without subject", () => {
  const createdAt = new Date("2026-12-15T12:00:00.000Z");

  const withSubject = formatContactTelegramMessage({
    name: "Ali Rezaei",
    email: "ali@example.com",
    subject: "Project Inquiry",
    message: "Hello, I would like to discuss a project.",
    createdAt,
  });

  assert.match(withSubject, /New Contact Message/);
  assert.match(withSubject, /Name: Ali Rezaei/);
  assert.match(withSubject, /Email: ali@example\.com/);
  assert.match(withSubject, /Subject: Project Inquiry/);
  assert.match(withSubject, /Submitted: 2026-12-15T12:00:00\.000Z/);
  assert.match(withSubject, /Hello, I would like to discuss a project\./);

  const withoutSubject = formatContactTelegramMessage({
    name: "Sara",
    email: "sara@example.com",
    subject: null,
    message: "Just saying hello from your portfolio.",
    createdAt,
  });

  assert.doesNotMatch(withoutSubject, /^Subject:/m);
});

test("telegram - truncates long messages to 4096 characters including metadata and ellipsis", () => {
  const createdAt = new Date("2026-12-15T12:00:00.000Z");
  const longBody = "x".repeat(5000);

  const formatted = formatContactTelegramMessage({
    name: "Ali Rezaei",
    email: "ali@example.com",
    subject: "Long Inquiry",
    message: longBody,
    createdAt,
  });

  assert.equal(formatted.length, 4096);
  assert.equal(formatted.endsWith("..."), true);
  assert.match(formatted, /^New Contact Message\n/);
  assert.match(formatted, /\nName: Ali Rezaei\n/);
  assert.match(formatted, /\nEmail: ali@example\.com\n/);
  assert.match(formatted, /\nSubject: Long Inquiry\n/);
  assert.match(formatted, /\nSubmitted: 2026-12-15T12:00:00\.000Z\n/);
  assert.match(formatted, /\nMessage:\nx+/);
});

test("telegram - successful delivery sends plain-text payload to Bot API", async () => {
  let capturedUrl = null;
  let capturedInit = null;

  const mockFetch = async (url, init) => {
    capturedUrl = url;
    capturedInit = init;
    return {
      ok: true,
      status: 200,
      async json() {
        return { ok: true, result: { message_id: 42 } };
      },
    };
  };

  const result = await sendContactTelegramNotification(
    {
      name: "Mohamad",
      email: "sender@example.com",
      subject: "Collaboration",
      message: "Let us collaborate on a Next.js project.",
      createdAt: new Date("2026-12-15T10:30:00.000Z"),
    },
    {
      env: {
        TELEGRAM_BOT_TOKEN: "test-bot-token",
        TELEGRAM_CHAT_ID: "123456789",
      },
      fetchImpl: mockFetch,
    }
  );

  assert.deepEqual(result, { sent: true });
  assert.equal(capturedUrl, "https://api.telegram.org/bottest-bot-token/sendMessage");
  assert.equal(capturedInit.method, "POST");
  assert.equal(capturedInit.headers["Content-Type"], "application/json");

  const body = JSON.parse(capturedInit.body);
  assert.equal(body.chat_id, "123456789");
  assert.equal("parse_mode" in body, false);
  assert.match(body.text, /New Contact Message/);
  assert.match(body.text, /Name: Mohamad/);
  assert.match(body.text, /Email: sender@example\.com/);
  assert.match(body.text, /Subject: Collaboration/);
  assert.match(body.text, /Submitted: 2026-12-15T10:30:00\.000Z/);
  assert.match(body.text, /Let us collaborate on a Next\.js project\./);
});

test("telegram - missing environment variables skips fetch gracefully", async () => {
  let fetchCalled = false;
  const mockFetch = async () => {
    fetchCalled = true;
    return { ok: true, status: 200, async json() { return { ok: true }; } };
  };

  const missingToken = await sendContactTelegramNotification(
    { name: "Test", email: "test@example.com", message: "Valid test message" },
    { env: { TELEGRAM_CHAT_ID: "123456" }, fetchImpl: mockFetch }
  );
  assert.deepEqual(missingToken, { sent: false, reason: "MISSING_CONFIG" });

  const missingChatId = await sendContactTelegramNotification(
    { name: "Test", email: "test@example.com", message: "Valid test message" },
    { env: { TELEGRAM_BOT_TOKEN: "token" }, fetchImpl: mockFetch }
  );
  assert.deepEqual(missingChatId, { sent: false, reason: "MISSING_CONFIG" });
  assert.equal(fetchCalled, false);
});

test("telegram - handles HTTP error and Telegram API ok:false gracefully", async () => {
  const httpFailure = await sendContactTelegramNotification(
    { name: "Test", email: "test@example.com", message: "Valid test message" },
    {
      env: { TELEGRAM_BOT_TOKEN: "token", TELEGRAM_CHAT_ID: "123" },
      fetchImpl: async () => ({
        ok: false,
        status: 502,
        async json() {
          return { ok: false };
        },
      }),
    }
  );
  assert.deepEqual(httpFailure, { sent: false, reason: "HTTP_ERROR", status: 502 });

  const apiFailure = await sendContactTelegramNotification(
    { name: "Test", email: "test@example.com", message: "Valid test message" },
    {
      env: { TELEGRAM_BOT_TOKEN: "token", TELEGRAM_CHAT_ID: "123" },
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json() {
          return { ok: false, description: "Bad Request: chat not found" };
        },
      }),
    }
  );
  assert.deepEqual(apiFailure, { sent: false, reason: "API_ERROR" });
});

test("telegram - handles invalid JSON response on 200 OK gracefully", async () => {
  const invalidJsonResult = await sendContactTelegramNotification(
    { name: "Test", email: "test@example.com", message: "Valid test message" },
    {
      env: { TELEGRAM_BOT_TOKEN: "token", TELEGRAM_CHAT_ID: "123" },
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json() {
          throw new SyntaxError("Unexpected token < in JSON");
        },
      }),
    }
  );

  assert.deepEqual(invalidJsonResult, { sent: false, reason: "INVALID_RESPONSE" });
});

test("telegram - handles network timeout and network errors gracefully", async () => {
  const timeoutFetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      init.signal.addEventListener("abort", () => {
        const abortErr = new Error("The operation was aborted");
        abortErr.name = "AbortError";
        reject(abortErr);
      });
    });

  const timeoutResult = await sendContactTelegramNotification(
    { name: "Test", email: "test@example.com", message: "Valid test message" },
    {
      env: { TELEGRAM_BOT_TOKEN: "token", TELEGRAM_CHAT_ID: "123" },
      fetchImpl: timeoutFetch,
      timeoutMs: 25,
    }
  );
  assert.deepEqual(timeoutResult, { sent: false, reason: "TIMEOUT" });

  const networkResult = await sendContactTelegramNotification(
    { name: "Test", email: "test@example.com", message: "Valid test message" },
    {
      env: { TELEGRAM_BOT_TOKEN: "token", TELEGRAM_CHAT_ID: "123" },
      fetchImpl: async () => {
        throw new Error("ECONNREFUSED");
      },
    }
  );
  assert.deepEqual(networkResult, { sent: false, reason: "NETWORK_ERROR" });
});

test("contact.service - database persistence succeeds even when Telegram notification fails or throws", async () => {
  let persistedCount = 0;
  let notifiedPayload = null;

  const baseDeps = {
    countRecent: async () => 0,
    hasDuplicate: async () => false,
    createContact: async (data) => {
      persistedCount += 1;
      return {
        success: true,
        id: `msg_${persistedCount}`,
        createdAt: new Date("2026-12-15T12:00:00.000Z"),
        ...data,
      };
    },
  };

  // Case A: Telegram returns failure object
  const res1 = await submitContactMessage(
    {
      name: "Reza",
      email: "reza-fail-obj@example.com",
      subject: "Hello",
      message: "This is a valid contact message for persistence test.",
      locale: "en",
    },
    { ipAddress: "127.0.0.1", userAgent: "node-test" },
    {
      ...baseDeps,
      notifyTelegram: async (payload) => {
        notifiedPayload = payload;
        return { sent: false, reason: "API_ERROR" };
      },
    }
  );

  assert.deepEqual(res1, { success: true });
  assert.equal(persistedCount, 1);
  assert.equal(notifiedPayload.email, "reza-fail-obj@example.com");
  assert.deepEqual(notifiedPayload.createdAt, new Date("2026-12-15T12:00:00.000Z"));

  // Case B: Telegram throws unexpectedly
  const res2 = await submitContactMessage(
    {
      name: "Reza",
      email: "reza-fail-throw@example.com",
      message: "This is another valid contact message for throw test.",
      locale: "en",
    },
    { ipAddress: "127.0.0.1", userAgent: "node-test" },
    {
      ...baseDeps,
      notifyTelegram: async () => {
        throw new Error("Unexpected Telegram error");
      },
    }
  );

  assert.deepEqual(res2, { success: true });
  assert.equal(persistedCount, 2);
});

test("contact.service - never sends Telegram notification for rejected or honeypot submissions", async () => {
  let notifyCalls = 0;
  const mockNotify = async () => {
    notifyCalls += 1;
    return { sent: true };
  };

  // 1. Honeypot
  const honeypotRes = await submitContactMessage(
    {
      name: "Bot",
      email: "bot@example.com",
      message: "Spam message that should be ignored silently.",
      website: "https://spam.example.com",
    },
    {},
    { notifyTelegram: mockNotify }
  );
  assert.deepEqual(honeypotRes, { success: true });

  // 2. Validation error
  const invalidRes = await submitContactMessage(
    {
      name: "A",
      email: "not-an-email",
      message: "short",
    },
    {},
    { notifyTelegram: mockNotify }
  );
  assert.equal(invalidRes.success, false);
  assert.equal(invalidRes.error, "VALIDATION_ERROR");

  // 3. DB rate-limited
  const rateLimitedRes = await submitContactMessage(
    {
      name: "User",
      email: "ratelimited@example.com",
      message: "Valid message that hits database rate limit.",
    },
    {},
    {
      countRecent: async () => 5,
      notifyTelegram: mockNotify,
    }
  );
  assert.equal(rateLimitedRes.success, false);
  assert.equal(rateLimitedRes.error, "RATE_LIMITED");

  // 4. Duplicate submission
  const duplicateRes = await submitContactMessage(
    {
      name: "User",
      email: "duplicate@example.com",
      message: "Valid message that is flagged as a duplicate.",
    },
    {},
    {
      countRecent: async () => 0,
      hasDuplicate: async () => true,
      notifyTelegram: mockNotify,
    }
  );
  assert.equal(duplicateRes.success, false);
  assert.equal(duplicateRes.error, "DUPLICATE_SUBMISSION");

  // 5. DB persistence error
  const dbErrorRes = await submitContactMessage(
    {
      name: "User",
      email: "dberror@example.com",
      message: "Valid message where database transaction fails.",
    },
    {},
    {
      countRecent: async () => 0,
      hasDuplicate: async () => false,
      createContact: async () => {
        throw new Error("DB transaction failed");
      },
      notifyTelegram: mockNotify,
    }
  );
  assert.equal(dbErrorRes.success, false);
  assert.equal(dbErrorRes.error, "INTERNAL_ERROR");

  assert.equal(notifyCalls, 0);
});

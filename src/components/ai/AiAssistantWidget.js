"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const WELCOME_MESSAGES = {
  fa: "«سلام! من دستیار هوشمند پورتفولیوی محمد هستم. میتونی درباره مهارتها، پروژهها، تجربیات کاری یا حتی موضوعات عمومی از من سؤال بپرسی.»",
  en: "Hi! I'm Mohamad's AI portfolio assistant. Ask me about his skills, projects, professional experience, or general topics.",
};

const SUGGESTED_QUESTIONS = {
  fa: [
    "مهارت‌های فنی و فناوری‌های اصلی محمد چیست؟",
    "درباره پروژه‌های منتشرشده در پورتفولیو توضیح بده.",
    "راه‌های ارتباط و همکاری با محمد کدام‌اند؟",
  ],
  en: [
    "What are Mohamad's core technical skills and stack?",
    "Tell me about the published projects in this portfolio.",
    "How can I contact Mohamad for collaboration?",
  ],
};

function generateEphemeralSessionId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  }
  return `sess_${Math.random().toString(36).slice(2, 14)}`;
}

/**
 * Floating AI Portfolio Assistant Widget (Client Component).
 * - Session-only React state (no localStorage, sessionStorage, or DB persistence).
 * - Uses Daylight/Nightfall semantic CSS tokens.
 * - Supports streaming NDJSON responses, cancellation, retry, and RTL/LTR.
 *
 * @param {Object} props
 * @param {"fa"|"en"} [props.locale="fa"]
 */
export function AiAssistantWidget({ locale = "fa" }) {
  const isFa = locale === "fa";
  const shouldReduceMotion = useReducedMotion();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorState, setErrorState] = useState(null); // { code, message, lastUserMessage }
  const [sessionId, setSessionId] = useState(() => generateEphemeralSessionId());

  const abortControllerRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: shouldReduceMotion ? "auto" : "smooth",
    });
  }, [shouldReduceMotion]);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, scrollToBottom]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        launcherRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleStopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
  }, []);

  const handleResetConversation = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setMessages([]);
    setErrorState(null);
    setInputValue("");
    setSessionId(generateEphemeralSessionId());
    inputRef.current?.focus();
  }, []);

  const sendMessage = useCallback(
    async (rawText, { isRetry = false } = {}) => {
      const trimmed = String(rawText || "").trim();
      if (!trimmed || isStreaming) return;

      setErrorState(null);
      if (!isRetry) {
        setInputValue("");
      }

      const historySnapshot = messages
        .filter((m) => (m.role === "user" || m.role === "assistant") && m.content.trim().length > 0)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const userMsgId = `u_${Date.now()}`;
      const assistantMsgId = `a_${Date.now()}`;

      setMessages((prev) => {
        const base = isRetry ? prev.filter((m) => m.id !== prev[prev.length - 1]?.id || m.content !== "") : prev;
        return [
          ...base,
          ...(isRetry ? [] : [{ id: userMsgId, role: "user", content: trimmed }]),
          { id: assistantMsgId, role: "assistant", content: "" },
        ];
      });

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);

      try {
        const response = await fetch("/api/ai/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: trimmed,
            history: historySnapshot,
            locale,
            sessionId,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errPayload = null;
          try {
            errPayload = await response.json();
          } catch {
            // Non-JSON error body
          }

          const code = errPayload?.error || (response.status === 429 ? "RATE_LIMITED" : "PROVIDER_OUTAGE");
          const friendlyMessage =
            errPayload?.message ||
            (isFa
              ? "خطا در برقراری ارتباط با دستیار هوشمند. لطفاً دوباره تلاش کنید."
              : "Could not reach the AI assistant. Please try again.");

          setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
          setErrorState({ code, message: friendlyMessage, lastUserMessage: trimmed });
          return;
        }

        if (!response.body) {
          throw new Error("EMPTY_STREAM");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let accumulatedText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const cleanLine = line.trim();
            if (!cleanLine) continue;

            let event;
            try {
              event = JSON.parse(cleanLine);
            } catch {
              continue;
            }

            if (event.type === "delta" && typeof event.text === "string") {
              accumulatedText += event.text;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: accumulatedText } : m
                )
              );
            } else if (event.type === "error") {
              setMessages((prev) =>
                accumulatedText
                  ? prev
                  : prev.filter((m) => m.id !== assistantMsgId)
              );
              setErrorState({
                code: event.code || "PROVIDER_OUTAGE",
                message:
                  event.message ||
                  (isFa
                    ? "دریافت پاسخ با وقفه مواجه شد."
                    : "The response was interrupted."),
                lastUserMessage: trimmed,
              });
            }
          }
        }
      } catch (err) {
        if (err?.name === "AbortError") {
          setMessages((prev) =>
            prev.filter((m) => m.id !== assistantMsgId || m.content.trim().length > 0)
          );
          return;
        }

        setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
        setErrorState({
          code: "STREAM_INTERRUPTED",
          message: isFa
            ? "ارتباط با سرویس قطع شد. لطفاً دوباره تلاش کنید."
            : "The connection was interrupted. Please try again.",
          lastUserMessage: trimmed,
        });
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [isStreaming, messages, locale, sessionId, isFa]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const welcomeText = isFa ? WELCOME_MESSAGES.fa : WELCOME_MESSAGES.en;
  const suggestions = isFa ? SUGGESTED_QUESTIONS.fa : SUGGESTED_QUESTIONS.en;

  const panelContent = (
    <section
      id="ai-assistant-dialog"
      role="dialog"
      aria-label={isFa ? "دستیار هوشمند پورتفولیو" : "AI Portfolio Assistant"}
      className={cn(
        "fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-border-strong bg-surface-glass-elevated shadow-2xl backdrop-blur-2xl",
        "w-[calc(100vw-24px)] max-w-[400px] h-[min(68vh,520px)]",
        "bottom-[calc(136px+env(safe-area-inset-bottom,0px))] end-3",
        "md:bottom-22 md:end-6 md:w-[400px] md:h-[min(72vh,550px)]",
        isFa ? "font-fa" : "font-en"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-surface/90 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground truncate">
              {isFa ? "دستیار هوشمند پورتفولیو" : "AI Portfolio Assistant"}
            </h2>
            <p className="text-[11px] text-text-secondary truncate">
              {isFa ? "پاسخگویی بر اساس داده‌های منتشرشده" : "Session-only • Published portfolio data"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleResetConversation}
            aria-label={isFa ? "گفت‌وگوی جدید" : "New conversation"}
            title={isFa ? "گفت‌وگوی جدید" : "New conversation"}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-surface-elevated/70 text-text-secondary transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              launcherRef.current?.focus();
            }}
            aria-label={isFa ? "بستن دستیار هوشمند" : "Close AI assistant"}
            title={isFa ? "بستن" : "Close"}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-surface-elevated/70 text-text-secondary transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5"
        aria-live="polite"
      >
        {/* Welcome Message */}
        <div className="flex justify-start">
          <div className="max-w-[88%] rounded-2xl rounded-ts-sm border border-border/80 bg-surface-elevated/90 px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed text-foreground shadow-xs">
            {welcomeText}
          </div>
        </div>

        {/* Suggested Questions (only before first user turn) */}
        {messages.length === 0 && (
          <div className="flex flex-col gap-2 pt-1">
            <span className="text-[11px] font-medium text-text-secondary">
              {isFa ? "سوالات پیشنهادی:" : "Suggested questions:"}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="cursor-pointer rounded-xl border border-border bg-surface/85 px-3 py-1.5 text-start text-xs text-foreground transition-colors hover:border-accent/60 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Session Messages */}
        {messages.map((msg, idx) => {
          const isUser = msg.role === "user";
          const isLastStreaming =
            isStreaming && !isUser && idx === messages.length - 1;

          return (
            <div
              key={msg.id}
              className={cn("flex", isUser ? "justify-end" : "justify-start")}
            >
              <div
                dir="auto"
                className={cn(
                  "max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed shadow-xs",
                  isUser
                    ? "rounded-te-sm bg-primary text-primary-foreground"
                    : "rounded-ts-sm border border-border/80 bg-surface-elevated/90 text-foreground"
                )}
              >
                {msg.content || (isLastStreaming ? (
                  <span className="inline-flex items-center gap-1.5 text-text-secondary">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                    <span>{isFa ? "در حال نوشتن..." : "Thinking..."}</span>
                  </span>
                ) : null)}
                {isLastStreaming && msg.content && (
                  <span
                    className="ms-1 inline-block h-3.5 w-1.5 align-middle bg-accent animate-pulse"
                    aria-hidden="true"
                  />
                )}
              </div>
            </div>
          );
        })}

        {/* Error / Quota Exhausted Banner */}
        {errorState && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-xl border border-danger/35 bg-danger-muted p-3 text-xs text-danger"
          >
            <p className="leading-relaxed">{errorState.message}</p>
            {errorState.lastUserMessage && errorState.code !== "QUOTA_EXHAUSTED" && (
              <div>
                <button
                  type="button"
                  onClick={() => sendMessage(errorState.lastUserMessage, { isRetry: true })}
                  className="cursor-pointer rounded-lg border border-danger/40 bg-surface px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  {isFa ? "تلاش مجدد" : "Retry"}
                </button>
              </div>
            )}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-border/80 bg-surface/90 p-3"
      >
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isStreaming}
          maxLength={2000}
          aria-label={isFa ? "پیام شما به دستیار هوشمند" : "Your message to the AI assistant"}
          placeholder={isFa ? "سوال خود را بپرسید..." : "Ask a question..."}
          className="min-w-0 flex-1 rounded-xl border border-border bg-input px-3.5 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted transition-colors focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus disabled:opacity-60"
        />

        {isStreaming ? (
          <button
            type="button"
            onClick={handleStopGeneration}
            aria-label={isFa ? "توقف پاسخ" : "Stop generating"}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-danger/40 bg-danger-muted px-3 text-xs font-semibold text-danger transition-colors hover:bg-danger/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {isFa ? "توقف" : "Stop"}
          </button>
        ) : (
          <button
            type="submit"
            disabled={!inputValue.trim()}
            aria-label={isFa ? "ارسال پیام" : "Send message"}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <svg
              className="h-4 w-4 rtl:rotate-180"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
            </svg>
          </button>
        )}
      </form>
    </section>
  );

  return (
    <>
      {shouldReduceMotion ? (
        isOpen ? panelContent : null
      ) : (
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {panelContent}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Floating Launcher Button (Clears MobileBottomNav cleanly) */}
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="ai-assistant-dialog"
        aria-label={
          isOpen
            ? isFa
              ? "بستن دستیار هوشمند"
              : "Close AI assistant"
            : isFa
              ? "باز کردن دستیار هوشمند پورتفولیو"
              : "Open AI portfolio assistant"
        }
        className={cn(
          "fixed z-50 inline-flex cursor-pointer items-center gap-2 rounded-full border border-border-strong bg-accent px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-accent-foreground shadow-lg transition-all duration-200 hover:brightness-105 active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
          "bottom-[calc(76px+env(safe-area-inset-bottom,0px))] end-3",
          "md:bottom-6 md:end-6"
        )}
      >
        <svg className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
        </svg>
        <span className="hidden sm:inline">
          {isFa ? "دستیار هوش مصنوعی" : "AI Assistant"}
        </span>
      </button>
    </>
  );
}

export default AiAssistantWidget;

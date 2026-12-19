/**
 * The DeepThink rule, in one place: a question creates a task, and only the
 * answer to that task can become the AI reply. A UI cannot ask its way around
 * it. The state is plain JSON so it can live in localStorage.
 */
export const DEEPTHINK_STORAGE_KEY = "flare-deepthink-v1";
export const MAX_QUESTION_LENGTH = 600;
export const MAX_ANSWER_LENGTH = 4000;
export const MAX_MESSAGES = 60;

export type DeepThinkRole = "user" | "ai";

export interface DeepThinkMessage {
  id: string;
  role: DeepThinkRole;
  text: string;
  createdAt: number;
  /** On an AI reply: how long the reader took to answer. */
  thinkingSeconds?: number;
}

export interface DeepThinkPending {
  id: string;
  question: string;
  askedAt: number;
  /** Set while the answer dialog is open; cleared when it closes. */
  startedAt: number | null;
}

export interface DeepThinkSession {
  messages: Array<DeepThinkMessage>;
  pending: DeepThinkPending | null;
}

export function emptySession(): DeepThinkSession {
  return { messages: [], pending: null };
}

export function createId(): string {
  const crypto = globalThis.crypto;
  if (crypto && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string"
    ? value.replace(/\r\n/g, "\n").trim().slice(0, maxLength)
    : "";
}

/** Reads a stored session, dropping anything that is not a valid message. */
export function normalizeSession(value: unknown): DeepThinkSession {
  const raw = asRecord(value);
  if (!raw) return emptySession();

  const messages: Array<DeepThinkMessage> = [];
  if (Array.isArray(raw.messages)) {
    for (const item of raw.messages) {
      const record = asRecord(item);
      if (!record) continue;
      const role = record.role;
      if (role !== "user" && role !== "ai") continue;
      const text = cleanText(
        record.text,
        role === "ai" ? MAX_ANSWER_LENGTH : MAX_QUESTION_LENGTH,
      );
      if (!text) continue;
      const createdAt = finiteNumber(record.createdAt) ?? Date.now();
      const message: DeepThinkMessage = {
        id: typeof record.id === "string" && record.id ? record.id : createId(),
        role,
        text,
        createdAt,
      };
      if (role === "ai") {
        message.thinkingSeconds = Math.max(
          0,
          finiteNumber(record.thinkingSeconds) ?? 0,
        );
      }
      messages.push(message);
    }
  }

  let pending: DeepThinkPending | null = null;
  const rawPending = asRecord(raw.pending);
  if (rawPending) {
    const question = cleanText(rawPending.question, MAX_QUESTION_LENGTH);
    if (question) {
      pending = {
        id:
          typeof rawPending.id === "string" && rawPending.id
            ? rawPending.id
            : createId(),
        question,
        askedAt: finiteNumber(rawPending.askedAt) ?? Date.now(),
        // A timer never resumes after a reload; the answer dialog starts it.
        startedAt: null,
      };
    }
  }

  return {
    messages: messages.slice(-MAX_MESSAGES),
    pending,
  };
}

function defaultStorage(): Pick<Storage, "getItem" | "setItem"> | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadSession(
  storage: Pick<Storage, "getItem"> | null = defaultStorage(),
): DeepThinkSession {
  if (!storage) return emptySession();
  try {
    const raw = storage.getItem(DEEPTHINK_STORAGE_KEY);
    if (!raw) return emptySession();
    return normalizeSession(JSON.parse(raw) as unknown);
  } catch {
    return emptySession();
  }
}

export function saveSession(
  session: DeepThinkSession,
  storage: Pick<Storage, "setItem"> | null = defaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(DEEPTHINK_STORAGE_KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

/** There can only be one unanswered question at a time. */
export function askQuestion(
  session: DeepThinkSession,
  rawQuestion: string,
  now: number,
  messageId = createId(),
): DeepThinkSession {
  if (session.pending) return session;
  const question = cleanText(rawQuestion, MAX_QUESTION_LENGTH);
  if (!question) return session;
  const userMessage: DeepThinkMessage = {
    id: messageId,
    role: "user",
    text: question,
    createdAt: now,
  };
  const pending: DeepThinkPending = {
    id: createId(),
    question,
    askedAt: now,
    startedAt: now,
  };
  return {
    messages: [...session.messages, userMessage].slice(-MAX_MESSAGES),
    pending,
  };
}

/** Starts (or restarts) the thinking clock when the answer dialog opens. */
export function startPending(
  session: DeepThinkSession,
  now: number,
): DeepThinkSession {
  if (!session.pending) return session;
  return {
    ...session,
    pending: { ...session.pending, startedAt: now },
  };
}

/** Stops the clock without dropping the task, for "answer later". */
export function pausePending(session: DeepThinkSession): DeepThinkSession {
  if (!session.pending || session.pending.startedAt === null) return session;
  return {
    ...session,
    pending: { ...session.pending, startedAt: null },
  };
}

/**
 * The only way a reply is born. The user's answer is the AI's answer; the
 * seconds are time spent between opening the dialog and pressing submit.
 */
export function submitAnswer(
  session: DeepThinkSession,
  rawAnswer: string,
  now: number,
  messageId = createId(),
): DeepThinkSession {
  const pending = session.pending;
  if (!pending) return session;
  const answer = cleanText(rawAnswer, MAX_ANSWER_LENGTH);
  if (!answer) return session;
  const startedAt = pending.startedAt ?? now;
  const thinkingSeconds = Math.max(0, (now - startedAt) / 1000);
  const reply: DeepThinkMessage = {
    id: messageId,
    role: "ai",
    text: answer,
    createdAt: now,
    thinkingSeconds,
  };
  return {
    messages: [...session.messages, reply].slice(-MAX_MESSAGES),
    pending: null,
  };
}

/** Abandons the task and removes the question that belonged to it. */
export function discardPending(session: DeepThinkSession): DeepThinkSession {
  if (!session.pending) return session;
  const last = session.messages.at(-1);
  const messages =
    last?.role === "user" && last.text === session.pending.question
      ? session.messages.slice(0, -1)
      : session.messages;
  return { messages, pending: null };
}

export function formatThinkingSeconds(
  seconds: number,
  locale: "zh" | "en",
): string {
  const value = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  if (value >= 60) {
    const total = Math.round(value);
    const minutes = Math.floor(total / 60);
    const rest = String(total % 60).padStart(2, "0");
    return locale === "en" ? `${minutes}m ${rest}` : `${minutes}分${rest}`;
  }
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** A short clock for the dialog, such as "0:12". */
export function formatClock(seconds: number): string {
  const total = Math.max(
    0,
    Math.floor(Number.isFinite(seconds) ? seconds : 0),
  );
  const minutes = Math.floor(total / 60);
  const rest = String(total % 60).padStart(2, "0");
  return `${minutes}:${rest}`;
}

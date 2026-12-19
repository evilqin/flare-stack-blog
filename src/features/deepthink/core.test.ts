import { describe, expect, it } from "vitest";
import {
  askQuestion,
  DEEPTHINK_STORAGE_KEY,
  discardPending,
  emptySession,
  formatClock,
  formatThinkingSeconds,
  loadSession,
  MAX_MESSAGES,
  normalizeSession,
  pausePending,
  saveSession,
  startPending,
  submitAnswer,
} from "./core";

const T = 1_000_000;

describe("DeepThink session", () => {
  it("turns a question into a pending task, never into an AI reply", () => {
    const session = askQuestion(emptySession(), "  Why is the sky blue?  ", T, "m1");
    expect(session.messages).toEqual([
      {
        id: "m1",
        role: "user",
        text: "Why is the sky blue?",
        createdAt: T,
      },
    ]);
    expect(session.messages.some((message) => message.role === "ai")).toBe(
      false,
    );
    expect(session.pending).toMatchObject({
      question: "Why is the sky blue?",
      askedAt: T,
      startedAt: T,
    });
  });

  it("ignores an empty question and blocks a second question while one is pending", () => {
    const empty = askQuestion(emptySession(), "   ", T);
    expect(empty).toEqual(emptySession());

    const first = askQuestion(emptySession(), "First?", T, "m1");
    const second = askQuestion(first, "Second?", T + 1, "m2");
    expect(second).toBe(first);
    expect(second.messages).toHaveLength(1);
  });

  it("uses the reader's answer as the AI reply and records how long it took", () => {
    const asked = askQuestion(emptySession(), "Why do we dream?", T, "m1");
    const answered = submitAnswer(asked, "  To sort memories.  ", T + 12_340, "a1");

    expect(answered.pending).toBeNull();
    expect(answered.messages).toHaveLength(2);
    expect(answered.messages[1]).toMatchObject({
      id: "a1",
      role: "ai",
      text: "To sort memories.",
      createdAt: T + 12_340,
    });
    expect(answered.messages[1]!.thinkingSeconds).toBeCloseTo(12.34);
  });

  it("stops the clock when the dialog is dismissed and restarts it on open", () => {
    const asked = askQuestion(emptySession(), "Question", T, "m1");
    const paused = pausePending(asked);
    expect(paused.pending?.startedAt).toBeNull();

    const resumed = startPending(paused, T + 30_000);
    expect(resumed.pending?.startedAt).toBe(T + 30_000);

    const answered = submitAnswer(resumed, "Answer", T + 33_500, "a1");
    expect(answered.messages[1]!.thinkingSeconds).toBeCloseTo(3.5);
  });

  it("ignores an empty answer and does nothing without a pending question", () => {
    const asked = askQuestion(emptySession(), "Question?", T, "m1");
    expect(submitAnswer(asked, "  ", T + 1)).toBe(asked);
    expect(submitAnswer(emptySession(), "Answer", T)).toEqual(emptySession());
  });

  it("discarding removes the pending task and the question that created it", () => {
    const asked = askQuestion(emptySession(), "Question?", T, "m1");
    const discarded = discardPending(asked);
    expect(discarded).toEqual(emptySession());
    expect(discardPending(emptySession())).toEqual(emptySession());
  });

  it("keeps the conversation bounded", () => {
    let session = emptySession();
    for (let index = 0; index < MAX_MESSAGES + 4; index += 1) {
      session = askQuestion(session, `Q${index}`, T + index, `q${index}`);
      session = submitAnswer(session, `A${index}`, T + index + 1, `a${index}`);
    }
    expect(session.messages).toHaveLength(MAX_MESSAGES);
    expect(session.messages.at(-1)?.text).toBe(`A${MAX_MESSAGES + 3}`);
  });
});

describe("DeepThink storage", () => {
  it("round-trips through storage and resets a stored timer so it never resumes after reload", () => {
    const asked = askQuestion(emptySession(), "Persisted?", T, "m1");
    const saved = new Map<string, string>();
    const storage = {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => {
        saved.set(key, value);
      },
    };

    expect(saveSession(asked, storage)).toBe(true);
    expect(saved.has(DEEPTHINK_STORAGE_KEY)).toBe(true);

    const loaded = loadSession(storage);
    expect(loaded.messages).toEqual(asked.messages);
    expect(loaded.pending?.question).toBe("Persisted?");
    expect(loaded.pending?.startedAt).toBeNull();
  });

  it("drops malformed messages and pending tasks instead of trusting stored JSON", () => {
    const loaded = normalizeSession({
      messages: [
        null,
        { role: "system", text: "ignored" },
        { role: "user", text: "  ", createdAt: 1 },
        { role: "user", text: " kept ", createdAt: "bad", id: "u1" },
        {
          role: "ai",
          text: 42,
          createdAt: 2,
          thinkingSeconds: -1,
        },
        {
          role: "ai",
          text: " answer ",
          createdAt: 3,
          thinkingSeconds: 4.2,
        },
      ],
      pending: { question: "   ", askedAt: 1 },
    });

    expect(loaded.messages).toHaveLength(2);
    expect(loaded.messages[0]).toMatchObject({ role: "user", text: "kept" });
    expect(loaded.messages[1]).toMatchObject({
      role: "ai",
      text: "answer",
      thinkingSeconds: 4.2,
    });
    expect(loaded.pending).toBeNull();
  });

  it("survives missing or broken storage", () => {
    expect(loadSession(null)).toEqual(emptySession());
    expect(saveSession(emptySession(), null)).toBe(false);
    const broken = {
      getItem: () => "{not json",
    };
    expect(loadSession(broken)).toEqual(emptySession());
  });
});

describe("DeepThink formatting", () => {
  it("matches the original seconds style", () => {
    expect(formatThinkingSeconds(0, "zh")).toBe("0");
    expect(formatThinkingSeconds(7.3, "zh")).toBe("7.3");
    expect(formatThinkingSeconds(12, "en")).toBe("12");
    expect(formatThinkingSeconds(65.2, "zh")).toBe("1分05");
    expect(formatThinkingSeconds(65.2, "en")).toBe("1m 05");
  });

  it("formats the dialog clock", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(9.9)).toBe("0:09");
    expect(formatClock(65)).toBe("1:05");
    expect(formatClock(-3)).toBe("0:00");
  });
});

import {
  ArrowUpRight,
  Clock3,
  LockKeyhole,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { FuwariModal } from "@/components/ui/fuwari-modal";
import { IconButton } from "@/components/ui/icon-button";
import { Textarea } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";
import {
  askQuestion,
  discardPending,
  emptySession,
  formatClock,
  formatThinkingSeconds,
  loadSession,
  MAX_ANSWER_LENGTH,
  MAX_QUESTION_LENGTH,
  pausePending,
  saveSession,
  startPending,
  submitAnswer,
  type DeepThinkSession,
} from "./core";
import "./deepthink-panel.css";

interface DeepThinkPanelProps {
  open: boolean;
  onClose: () => void;
}

/**
 * The "AI" chat. Every question opens a modal that asks the reader to answer
 * that same question; only that answer becomes the AI reply.
 */
export function DeepThinkPanel({ open, onClose }: DeepThinkPanelProps) {
  const [session, setSession] = useState<DeepThinkSession>(() =>
    loadSession(),
  );
  const [draft, setDraft] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerOpen, setAnswerOpen] = useState(false);
  const [timerNow, setTimerNow] = useState(() => Date.now());
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const answerRef = useRef<HTMLTextAreaElement>(null);
  const pendingActionRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const inputId = useId();
  const answerId = useId();
  const answerHintId = useId();

  const pending = session.pending;
  const locale = getLocale() === "en" ? "en" : "zh";

  useEffect(() => {
    saveSession(session);
  }, [session]);

  useEffect(() => {
    if (open) return;
    setAnswerOpen(false);
    setSession((current) => pausePending(current));
  }, [open]);

  useEffect(() => {
    if (!answerOpen || !pending?.startedAt) return;
    setTimerNow(Date.now());
    const timer = window.setInterval(() => setTimerNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [answerOpen, pending?.startedAt]);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [open, session.messages.length, session.pending, answerOpen]);

  const ask = useCallback(
    (raw: string) => {
      const question = raw.trim();
      if (!question || session.pending) return;
      const now = Date.now();
      setTimerNow(now);
      setAnswer("");
      setSession((current) => askQuestion(current, question, now));
      setDraft("");
      setAnswerOpen(true);
    },
    [session.pending],
  );

  const openAnswer = useCallback(() => {
    const now = Date.now();
    setTimerNow(now);
    setAnswer("");
    setSession((current) => startPending(current, now));
    setAnswerOpen(true);
  }, []);

  const closeAnswer = useCallback(() => {
    setAnswerOpen(false);
    setAnswer("");
    setSession((current) => pausePending(current));
  }, []);

  const submit = useCallback(() => {
    if (!pending || !answer.trim()) return;
    const now = Date.now();
    setSession((current) => submitAnswer(current, answer, now));
    setAnswer("");
    setAnswerOpen(false);
  }, [answer, pending]);

  const discard = useCallback(() => {
    setAnswerOpen(false);
    setAnswer("");
    setSession((current) => discardPending(current));
  }, []);

  const clearConversation = useCallback(() => {
    setAnswerOpen(false);
    setAnswer("");
    setDraft("");
    setSession(emptySession());
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(draft);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      ask(draft);
    }
  };

  const handleAnswerKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (
      event.key === "Enter" &&
      (event.ctrlKey || event.metaKey) &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit();
    }
  };

  const elapsedSeconds = pending?.startedAt
    ? Math.max(0, (timerNow - pending.startedAt) / 1000)
    : 0;
  const showEmpty = session.messages.length === 0 && !pending;
  const canClear = session.messages.length > 0 || pending !== null;
  const suggestions = [
    m.deepthink_suggestion_1(),
    m.deepthink_suggestion_2(),
    m.deepthink_suggestion_3(),
  ];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      side="right"
      size="lg"
      className="deepthink-sheet"
      aria-labelledby={headingId}
      initialFocus={() =>
        session.pending ? pendingActionRef.current : inputRef.current
      }
    >
      <div className="deepthink-shell">
        <header className="deepthink-header">
          <div className="deepthink-brand">
            <span className="deepthink-brand-icon" aria-hidden="true">
              <Sparkles size={18} strokeWidth={1.7} />
            </span>
            <div className="deepthink-brand-copy">
              <h2 id={headingId} className="deepthink-title">
                {m.deepthink_panel_title()}
              </h2>
              <p className="deepthink-subtitle">
                {m.deepthink_panel_subtitle()}
              </p>
            </div>
          </div>
          <div className="deepthink-header-actions">
            <IconButton
              label={m.deepthink_clear()}
              size="sm"
              disabled={!canClear}
              onClick={clearConversation}
            >
              <Trash2 size={15} aria-hidden="true" />
            </IconButton>
            <IconButton
              label={m.common_close()}
              size="sm"
              onClick={onClose}
            >
              <X size={16} aria-hidden="true" />
            </IconButton>
          </div>
        </header>

        <div
          ref={listRef}
          className="deepthink-messages"
          aria-live="polite"
        >
          {showEmpty ? (
            <div className="deepthink-empty">
              <span className="deepthink-empty-mark" aria-hidden="true">
                <Sparkles size={22} strokeWidth={1.6} />
              </span>
              <h3 className="deepthink-empty-title">
                {m.deepthink_empty_title()}
              </h3>
              <p className="deepthink-empty-desc">
                {m.deepthink_empty_desc()}
              </p>
              <div
                className="deepthink-suggestions"
                aria-label={m.deepthink_suggestions_label()}
              >
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    className="deepthink-suggestion"
                    onClick={() => ask(suggestion)}
                  >
                    <span>{suggestion}</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {session.messages.map((message) => (
            <article
              key={message.id}
              className={
                message.role === "user"
                  ? "deepthink-msg deepthink-msg-user"
                  : "deepthink-msg deepthink-msg-ai"
              }
            >
              {message.role === "ai" ? (
                <>
                  <div className="deepthink-msg-meta">
                    <Sparkles
                      size={11}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>{m.deepthink_ai()}</span>
                  </div>
                  {typeof message.thinkingSeconds === "number" ? (
                    <p className="deepthink-msg-lead">
                      <Clock3 size={11} aria-hidden="true" />
                      {m.deepthink_reply_lead({
                        seconds: formatThinkingSeconds(
                          message.thinkingSeconds,
                          locale,
                        ),
                      })}
                    </p>
                  ) : null}
                </>
              ) : null}
              <p className="deepthink-msg-text">{message.text}</p>
            </article>
          ))}

          {pending ? (
            <div className="deepthink-pending" role="status">
              <div className="deepthink-pending-head">
                <Clock3 size={14} aria-hidden="true" />
                <span>{m.deepthink_pending_title()}</span>
              </div>
              <p className="deepthink-pending-question">
                {pending.question}
              </p>
              <div className="deepthink-pending-actions">
                <button
                  ref={pendingActionRef}
                  type="button"
                  className={buttonClass({ variant: "primary", size: "sm" })}
                  onClick={openAnswer}
                >
                  {m.deepthink_pending_action()}
                </button>
                <button
                  type="button"
                  className={buttonClass({
                    variant: "text",
                    size: "sm",
                    tone: "danger",
                  })}
                  aria-label={m.deepthink_pending_discard_label()}
                  onClick={discard}
                >
                  {m.deepthink_pending_discard()}
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="deepthink-composer">
          <form className="deepthink-composer-form" onSubmit={handleSubmit}>
            <label className="deepthink-sr-only" htmlFor={inputId}>
              {m.deepthink_input_label()}
            </label>
            <Textarea
              ref={inputRef}
              id={inputId}
              className="deepthink-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder={
                pending
                  ? m.deepthink_input_placeholder_pending()
                  : m.deepthink_input_placeholder()
              }
              disabled={Boolean(pending)}
              autoGrow
              rows={1}
              maxRows={5}
              maxLength={MAX_QUESTION_LENGTH}
            />
            <button
              type="submit"
              className="deepthink-send"
              disabled={Boolean(pending) || !draft.trim()}
              aria-label={m.deepthink_send()}
              title={m.deepthink_send()}
            >
              <Send size={16} aria-hidden="true" />
            </button>
          </form>
          <p className="deepthink-footnote">
            <LockKeyhole size={11} aria-hidden="true" />
            <span>{m.deepthink_storage_note()}</span>
          </p>
        </div>

        <FuwariModal
          open={answerOpen && Boolean(pending)}
          onClose={closeAnswer}
          className="deepthink-answer-modal"
          title={m.deepthink_modal_title()}
          initialFocus={() => answerRef.current}
          fallbackFocus={() => inputRef.current}
        >
          {pending ? (
            <div className="deepthink-answer">
              <p className="deepthink-answer-desc">
                {m.deepthink_modal_desc()}
              </p>
              <blockquote className="deepthink-answer-question">
                <span className="deepthink-answer-label">
                  {m.deepthink_modal_question_label()}
                </span>
                <p>{pending.question}</p>
              </blockquote>
              <div className="deepthink-answer-row">
                <label htmlFor={answerId} className="deepthink-answer-label">
                  {m.deepthink_modal_answer_label()}
                </label>
                <span className="deepthink-timer">
                  <Clock3 size={12} aria-hidden="true" />
                  {m.deepthink_modal_timer({
                    time: formatClock(elapsedSeconds),
                  })}
                </span>
              </div>
              <Textarea
                ref={answerRef}
                id={answerId}
                className="deepthink-answer-input"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                onKeyDown={handleAnswerKeyDown}
                placeholder={m.deepthink_modal_answer_placeholder()}
                autoGrow
                rows={4}
                maxRows={10}
                maxLength={MAX_ANSWER_LENGTH}
                aria-describedby={answerHintId}
              />
              <p id={answerHintId} className="deepthink-answer-hint">
                {m.deepthink_modal_hint()}
              </p>
              <div className="deepthink-answer-actions">
                <Button variant="plain" onClick={closeAnswer}>
                  {m.deepthink_modal_cancel()}
                </Button>
                <Button
                  variant="primary"
                  disabled={!answer.trim()}
                  onClick={submit}
                >
                  {m.deepthink_modal_submit()}
                </Button>
              </div>
            </div>
          ) : null}
        </FuwariModal>
      </div>
    </Sheet>
  );
}

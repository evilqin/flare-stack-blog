// @vitest-environment jsdom
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { m } from "@/paraglide/messages";
import { DEEPTHINK_STORAGE_KEY } from "./core";

vi.mock("@/hooks/use-motion", () => ({
  MOTION: { popover: 0, modal: 0, panel: 0 },
  useMotionPresence: (open: boolean) => open,
  useReducedMotion: () => true,
}));

import { DeepThinkPanel } from "./deepthink-panel";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(() => {
  if (!("ResizeObserver" in globalThis)) {
    vi.stubGlobal("ResizeObserver", ResizeObserverStub);
  }
});

beforeEach(() => {
  localStorage.clear();
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
  };
});

afterEach(() => {
  localStorage.clear();
  document.body.innerHTML = "";
});

function messagesRegion() {
  return document.querySelector<HTMLElement>(".deepthink-messages")!;
}

function answerDialog() {
  return document.querySelector<HTMLDialogElement>(
    ".deepthink-answer-modal",
  )!;
}

function ask(question: string) {
  const input = screen.getByLabelText(m.deepthink_input_label());
  fireEvent.change(input, { target: { value: question } });
  fireEvent.click(
    screen.getByRole("button", { name: m.deepthink_send() }),
  );
}

it("asks the reader to answer the question they just asked, then uses that answer as the AI reply", async () => {
  render(createElement(DeepThinkPanel, { open: true, onClose: () => {} }));

  ask("如何让博客加载更快？");

  expect(
    document.querySelector(".deepthink-msg-user")?.textContent,
  ).toContain("如何让博客加载更快？");
  expect(screen.queryByText(/已深度思考|Thought deeply/)).toBeNull();

  const dialog = answerDialog();
  await waitFor(() => expect(dialog.open).toBe(true));
  expect(
    within(dialog).getByText(m.deepthink_modal_title()),
  ).toBeTruthy();
  expect(dialog.textContent).toContain(m.deepthink_modal_desc());
  expect(dialog.textContent).toContain("如何让博客加载更快？");

  const answer = within(dialog).getByLabelText(
    m.deepthink_modal_answer_label(),
  );
  fireEvent.change(answer, { target: { value: "因为前端包太大了。" } });
  fireEvent.click(
    within(dialog).getByRole("button", { name: m.deepthink_modal_submit() }),
  );

  await waitFor(() => expect(dialog.open).toBe(false));
  expect(
    within(messagesRegion()).getByText("因为前端包太大了。"),
  ).toBeTruthy();
  expect(
    within(messagesRegion()).getByText(
      /^(Thought deeply for \d+(\.\d)?s:|已深度思考\d+(\.\d)?秒：)$/,
    ),
  ).toBeTruthy();
  expect(screen.queryByText(m.deepthink_pending_title())).toBeNull();
  expect(
    (screen.getByLabelText(m.deepthink_input_label()) as HTMLTextAreaElement)
      .disabled,
  ).toBe(false);
});

it("keeps the pending question when the dialog is dismissed, and can discard it", async () => {
  render(createElement(DeepThinkPanel, { open: true, onClose: () => {} }));

  ask("今天午餐吃什么？");
  const dialog = answerDialog();
  await waitFor(() => expect(dialog.open).toBe(true));

  fireEvent.click(
    within(dialog).getByRole("button", { name: m.deepthink_modal_cancel() }),
  );
  await waitFor(() => expect(dialog.open).toBe(false));

  expect(screen.getByText(m.deepthink_pending_title())).toBeTruthy();
  expect(
    (screen.getByLabelText(m.deepthink_input_label()) as HTMLTextAreaElement)
      .disabled,
  ).toBe(true);

  fireEvent.click(
    screen.getByRole("button", { name: m.deepthink_pending_action() }),
  );
  await waitFor(() => expect(dialog.open).toBe(true));
  fireEvent.click(
    within(dialog).getByRole("button", { name: m.deepthink_modal_cancel() }),
  );
  await waitFor(() => expect(dialog.open).toBe(false));

  fireEvent.click(
    screen.getByRole("button", { name: m.deepthink_pending_discard_label() }),
  );
  expect(within(messagesRegion()).queryByText("今天午餐吃什么？")).toBeNull();
  expect(screen.queryByText(m.deepthink_pending_title())).toBeNull();
  expect(
    (screen.getByLabelText(m.deepthink_input_label()) as HTMLTextAreaElement)
      .disabled,
  ).toBe(false);
});

it("remembers the conversation across mounts and can clear it", async () => {
  const first = render(
    createElement(DeepThinkPanel, { open: true, onClose: () => {} }),
  );
  ask("为什么我总是拖延？");
  const dialog = answerDialog();
  await waitFor(() => expect(dialog.open).toBe(true));
  fireEvent.change(
    within(dialog).getByLabelText(m.deepthink_modal_answer_label()),
    { target: { value: "因为害怕开始。" } },
  );
  fireEvent.click(
    within(dialog).getByRole("button", { name: m.deepthink_modal_submit() }),
  );
  await waitFor(() => expect(dialog.open).toBe(false));
  expect(localStorage.getItem(DEEPTHINK_STORAGE_KEY)).toContain(
    "因为害怕开始。",
  );

  first.unmount();
  render(createElement(DeepThinkPanel, { open: true, onClose: () => {} }));
  expect(screen.getByText("为什么我总是拖延？")).toBeTruthy();
  expect(screen.getByText("因为害怕开始。")).toBeTruthy();

  fireEvent.click(
    screen.getByRole("button", { name: m.deepthink_clear() }),
  );
  expect(screen.queryByText("为什么我总是拖延？")).toBeNull();
  expect(screen.getByText(m.deepthink_empty_title())).toBeTruthy();
});

it("sends a suggestion chip straight to the answer dialog", async () => {
  render(createElement(DeepThinkPanel, { open: true, onClose: () => {} }));

  const suggestion = m.deepthink_suggestion_1();
  fireEvent.click(screen.getByRole("button", { name: suggestion }));
  const dialog = answerDialog();
  await waitFor(() => expect(dialog.open).toBe(true));
  expect(dialog.textContent).toContain(suggestion);
});

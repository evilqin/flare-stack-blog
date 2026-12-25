import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { getLocale } from "@/paraglide/runtime";
import "./prank-verification.css";

/**
 * 整蛊「人机验证」彩蛋。
 *
 * 页面做成 Cloudflare Challenge / Turnstile 的样子：全屏浅灰挑战页、官方云朵
 * 标识、300×65 的 Turnstile 复选框和 Ray ID 页脚。前两轮是复选框，后三轮是
 * 九宫格选图；全部完成后再揭晓「你被耍了」。
 */
const STAGE_COUNT = 5;
const GRID_START_INDEX = 2;
const CHECK_MS = 1300;
const SUCCESS_MS = 1000;
const FAILED_MS = 1000;
const CLOUDFLARE_FAVICON = "/cloudflare-icon.svg";
const RAY_PLACEHOLDER = "8f3c1a7d9e2b4f60";

type Phase = "idle" | "checking" | "success" | "failed" | "done";
type Locale = "zh" | "en";

const COPY: Record<
  Locale,
  {
    heading: string;
    description: string;
    gridDescription: string;
    verify: string;
    checking: string;
    success: string;
    privacy: string;
    help: string;
    gridPrefix: string;
    gridSuffix: string;
    gridVerify: string;
    gridWrong: string;
  }
> = {
  zh: {
    heading: "请验证您是真人",
    description: "此网站使用 Cloudflare 来验证您的连接是否安全。",
    gridDescription: "请按提示选择所有匹配的图片，然后点击验证。",
    verify: "请验证您是真人",
    checking: "正在验证...",
    success: "成功！",
    privacy: "隐私",
    help: "帮助",
    gridPrefix: "请选择所有包含",
    gridSuffix: "的图片",
    gridVerify: "验证",
    gridWrong: "部分选择不正确，请重新选择",
  },
  en: {
    heading: "Verify you are human",
    description:
      "This website uses Cloudflare to verify that your connection is secure.",
    gridDescription: "Select all matching images, then click Verify.",
    verify: "Verify you are human",
    checking: "Verifying...",
    success: "Success!",
    privacy: "Privacy",
    help: "Help",
    gridPrefix: "Select all images with ",
    gridSuffix: "",
    gridVerify: "Verify",
    gridWrong: "Some selections are incorrect. Please try again.",
  },
};

interface GridChallenge {
  target: string;
  labelZh: string;
  labelEn: string;
  distractors: string[];
}

const GRID_CHALLENGES: GridChallenge[] = [
  {
    target: "🚦",
    labelZh: "红绿灯",
    labelEn: "traffic lights",
    distractors: ["🏠", "🚗", "🚌", "🌳", "☁️", "🚧", "🏢", "🌻", "🌊"],
  },
  {
    target: "🚌",
    labelZh: "公交车",
    labelEn: "buses",
    distractors: ["🚗", "🚕", "🚲", "🏠", "🌳", "🚦", "🏢", "☁️", "🏀"],
  },
  {
    target: "⛰️",
    labelZh: "山",
    labelEn: "mountains",
    distractors: ["🌳", "🌊", "🏠", "☁️", "🚗", "🦅", "🌻", "🚧", "🐦"],
  },
  {
    target: "🐱",
    labelZh: "猫",
    labelEn: "cats",
    distractors: ["🐶", "🐰", "🐦", "🐟", "🌳", "🏠", "☁️", "🌙", "🚗"],
  },
  {
    target: "🌳",
    labelZh: "树",
    labelEn: "trees",
    distractors: ["🏠", "🚗", "⛰️", "☁️", "🌊", "🏢", "🚦", "🌻", "🐦"],
  },
  {
    target: "🚗",
    labelZh: "汽车",
    labelEn: "cars",
    distractors: ["🚌", "🚕", "🚲", "🏠", "🌳", "🚦", "🚧", "☁️", "🐦"],
  },
];

/** 生成 3×3 网格：目标物随机散落，其余用干扰物填充。 */
function buildGrid(challenge: GridChallenge, targetCount: number): string[] {
  const positions = new Set<number>();
  while (positions.size < targetCount) {
    positions.add(Math.floor(Math.random() * 9));
  }
  const distractors = [...challenge.distractors].sort(
    () => Math.random() - 0.5,
  );
  const cells: string[] = [];
  let di = 0;
  for (let i = 0; i < 9; i++) {
    cells.push(
      positions.has(i)
        ? challenge.target
        : distractors[di++ % distractors.length],
    );
  }
  return cells;
}

const FINAL_COPY: Record<
  Locale,
  { title: string; lines: string[]; ps: string }
> = {
  zh: {
    title: "你被耍了",
    lines: [
      "别难过，刚才那几分钟不是你在浪费时间，是页面在合理利用你的时间。",
      "五轮验证，没有一题是真的。恭喜解锁“被页面耍”成就。",
      "下次看到复选框或九宫格选完又原地刷新，直接走人就好。",
    ],
    ps: "这个页面没有任何真实功能，纯粹用来整蛊。",
  },
  en: {
    title: "You got played",
    lines: [
      "Don't be upset — those few minutes weren't you wasting time; the page was wisely using yours.",
      "Five verification rounds, not a single real one. Achievement unlocked: “Played by a webpage.”",
      "Next time a checkbox or image grid reloads the same page, just walk away.",
    ],
    ps: "This page has no real purpose — it exists purely to prank you.",
  },
};

const PRIVACY_URL = "https://www.cloudflare.com/privacypolicy/";
const HELP_URL = "https://developers.cloudflare.com/turnstile/";

// B 站 iframe 播放器。内嵌在本页才能继承用户点击手势,从而带声音自动播放。
const RICKROLL_PLAYER_URL =
  "https://player.bilibili.com/player.html?bvid=BV1GJ411x7h7&autoplay=1&mute=0&high_quality=1";

function makeRayId(): string {
  try {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
  } catch {
    return Math.floor(Math.random() * 0xffffffffffffffff)
      .toString(16)
      .padStart(16, "0");
  }
}

export function PrankVerification() {
  const locale: Locale = getLocale() === "en" ? "en" : "zh";
  const copy = COPY[locale];
  const finalCopy = FINAL_COPY[locale];

  const [stageIndex, setStageIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [selectedCells, setSelectedCells] = useState<Set<number>>(new Set());
  const [rayId, setRayId] = useState(RAY_PLACEHOLDER);
  const [enabled, setEnabled] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isGridStage = stageIndex >= GRID_START_INDEX;
  const gridIndex = Math.max(0, stageIndex - GRID_START_INDEX);
  const challenge = GRID_CHALLENGES[gridIndex % GRID_CHALLENGES.length];
  const targetCount = 2 + (gridIndex % 3);
  const grid = useMemo(
    () => (isGridStage ? buildGrid(challenge, targetCount) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isGridStage, gridIndex],
  );

  // 读取整蛊功能的开关状态(站长可关闭)
  useEffect(() => {
    try {
      if (localStorage.getItem("flare_prank_enabled") === "off") {
        setEnabled(false);
      }
    } catch {
      // localStorage 不可用时忽略
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // 每轮重新生成 Ray ID，让“重新载入”后的页脚看起来不同
  useEffect(() => {
    setRayId(makeRayId());
  }, [stageIndex]);

  // 揭晓时通知音乐播放器暂停,避免与瑞克摇同时出声
  useEffect(() => {
    if (phase === "done") {
      window.dispatchEvent(new CustomEvent("flare:prank-reveal"));
    }
  }, [phase]);

  const active = enabled && phase !== "done";

  // 挑战页打开时锁住站点滚动，并把标签页图标换成 Cloudflare 图标
  useEffect(() => {
    if (!active) return;
    const previousBody = document.body.style.overflow;
    const previousHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const icons = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'),
    );
    const previousIcons = icons.map((icon) => icon.getAttribute("href"));
    let createdIcon: HTMLLinkElement | null = null;
    if (icons.length > 0) {
      for (const icon of icons) icon.setAttribute("href", CLOUDFLARE_FAVICON);
    } else {
      createdIcon = document.createElement("link");
      createdIcon.rel = "icon";
      createdIcon.href = CLOUDFLARE_FAVICON;
      document.head.appendChild(createdIcon);
    }

    return () => {
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousHtml;
      icons.forEach((icon, index) => {
        const previous = previousIcons[index];
        if (previous === null) icon.removeAttribute("href");
        else icon.setAttribute("href", previous);
      });
      createdIcon?.remove();
    };
  }, [active]);

  const toggleEnabled = () => {
    setEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(
          "flare_prank_enabled",
          next ? "on" : "off",
        );
      } catch {
        // ignore
      }
      return next;
    });
  };

  const goNext = () => {
    if (stageIndex >= STAGE_COUNT - 1) {
      setPhase("done");
    } else {
      setStageIndex((index) => index + 1);
      setPhase("idle");
      setSelectedCells(new Set());
    }
  };

  const handleVerify = () => {
    if (isGridStage || phase !== "idle") return;
    setPhase("checking");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setPhase("success");
      timerRef.current = setTimeout(goNext, SUCCESS_MS);
    }, CHECK_MS);
  };

  const handleGridVerify = () => {
    if (!isGridStage || phase !== "idle" || selectedCells.size === 0) return;

    const targetSet = new Set<number>();
    grid.forEach((emoji, index) => {
      if (emoji === challenge.target) targetSet.add(index);
    });
    const isCorrect =
      selectedCells.size === targetSet.size &&
      [...targetSet].every((index) => selectedCells.has(index));

    if (timerRef.current) clearTimeout(timerRef.current);

    if (!isCorrect) {
      setPhase("failed");
      setSelectedCells(new Set());
      timerRef.current = setTimeout(() => setPhase("idle"), FAILED_MS);
      return;
    }

    setPhase("checking");
    timerRef.current = setTimeout(() => {
      setPhase("success");
      timerRef.current = setTimeout(goNext, SUCCESS_MS);
    }, CHECK_MS);
  };

  // 站长通过完成页上的开关关闭后,直接显示"已关闭"
  if (!enabled) {
    return (
      <div className="mx-auto max-w-md px-6 py-10 md:py-16">
        <div className="border border-border/40 bg-background shadow-2xl px-6 py-12 text-center space-y-4">
          <p className="text-lg font-serif font-medium text-foreground">
            {locale === "zh" ? "人机验证已关闭" : "Human verification is disabled"}
          </p>
          <p className="text-sm text-muted-foreground">
            {locale === "zh"
              ? "此功能当前未启用。"
              : "This feature is currently disabled."}
          </p>
          <div className="flex flex-col items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center justify-center px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest border border-border/40 text-foreground hover:border-foreground/60 transition-colors"
            >
              {locale === "zh" ? "返回首页" : "Back home"}
            </Link>
            {/* 站长在此重新开启整蛊验证 */}
            <button
              type="button"
              onClick={toggleEnabled}
              aria-pressed={false}
              className="inline-flex items-center gap-2.5 text-xs text-muted-foreground/70 hover:text-foreground transition-colors"
            >
              <span className="relative inline-flex h-5 w-9 items-center rounded-full bg-muted-foreground/30 transition-colors">
                <span className="inline-block h-4 w-4 transform translate-x-0.5 rounded-full bg-background shadow transition-transform" />
              </span>
              {locale === "zh"
                ? "重新开启整蛊人机验证"
                : "Re-enable prank verification"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="mx-auto max-w-md px-6 py-10 md:py-16">
        <div className="border border-border/40 bg-background shadow-2xl text-center px-6 py-12 space-y-6">
          <div className="flex flex-col items-center gap-3">
            <span className="text-5xl" role="img" aria-label="clown">
              🤡
            </span>
            <h1 className="text-3xl md:text-4xl font-serif font-black tracking-tight text-foreground">
              {finalCopy.title}
            </h1>
          </div>
          <div className="space-y-3 text-sm md:text-base text-muted-foreground leading-relaxed">
            {finalCopy.lines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>

          {/* 内嵌播放瑞克摇:同一页面内继承用户点击手势,可带声音自动播放 */}
          <div className="relative aspect-video w-full overflow-hidden rounded-sm border border-border/30 bg-black">
            <div
              className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_35%,#3a1c2b,#08080a_72%)]"
              aria-hidden="true"
            >
              <div className="flex flex-col items-center gap-2 text-white/65">
                <span className="grid h-11 w-11 place-items-center rounded-full border border-white/35 pl-0.5 text-sm">
                  ▶
                </span>
                <span className="text-[11px] tracking-wide">
                  Never Gonna Give You Up
                </span>
              </div>
            </div>
            <iframe
              src={RICKROLL_PLAYER_URL}
              className="relative w-full h-full"
              allow="autoplay; fullscreen; encrypted-media"
              allowFullScreen
              scrolling="no"
              frameBorder="0"
              title="Never Gonna Give You Up"
            />
          </div>

          <p className="text-xs text-muted-foreground/60">{finalCopy.ps}</p>
          <div className="flex flex-col items-center gap-4 pt-2">
            <Link
              to="/"
              className="inline-flex items-center px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest border border-border/40 text-foreground hover:border-foreground/60 transition-colors"
            >
              {locale === "zh" ? "返回首页" : "Back home"}
            </Link>
            {/* 站长开关:关闭后本页显示"已关闭",不再走整蛊流程 */}
            <button
              type="button"
              onClick={toggleEnabled}
              aria-pressed={enabled}
              className="inline-flex items-center gap-2.5 text-xs text-muted-foreground/70 hover:text-foreground transition-colors"
            >
              <span
                className={cn(
                  "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                  enabled ? "bg-foreground" : "bg-muted-foreground/30",
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-background shadow transition-transform",
                    enabled ? "translate-x-[18px]" : "translate-x-0.5",
                  )}
                />
              </span>
              {locale === "zh" ? "整蛊人机验证" : "Prank verification"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const checking = phase === "checking";
  const success = phase === "success";
  const label = checking
    ? copy.checking
    : success
      ? copy.success
      : copy.verify;

  return (
    <div className="cf-challenge" role="dialog" aria-modal="true">
      <header className="cf-header">
        <div className="cf-brand" aria-label="Cloudflare">
          <img
            src="/cloudflare-icon.svg"
            alt=""
            className="cf-brand-icon"
            draggable={false}
          />
          <img
            src="/cloudflare-wordmark.svg"
            alt="Cloudflare"
            className="cf-brand-word"
            draggable={false}
          />
        </div>
      </header>

      <main className="cf-main">
        <div className="cf-reload" key={stageIndex}>
          <h1 className="cf-heading">{copy.heading}</h1>
          <p className="cf-description">
            {isGridStage ? copy.gridDescription : copy.description}
          </p>

          {isGridStage ? (
            <div className="cf-grid" data-state={phase}>
              <p className="cf-grid-prompt">
                {copy.gridPrefix}
                <strong>
                  {locale === "zh" ? challenge.labelZh : challenge.labelEn}
                </strong>
                {copy.gridSuffix}
              </p>
              <div
                className="cf-grid-tiles"
                role="group"
                aria-label={`${copy.gridPrefix}${
                  locale === "zh" ? challenge.labelZh : challenge.labelEn
                }${copy.gridSuffix}`}
              >
                {grid.map((emoji, index) => {
                  const selected = selectedCells.has(index);
                  return (
                    <button
                      key={index}
                      type="button"
                      className={cn(
                        "cf-grid-cell",
                        selected && "is-selected",
                      )}
                      disabled={phase !== "idle"}
                      aria-pressed={selected}
                      aria-label={`${locale === "zh" ? "图片" : "Image"} ${
                        index + 1
                      }`}
                      onClick={() => {
                        if (phase !== "idle") return;
                        setSelectedCells((prev) => {
                          const next = new Set(prev);
                          if (next.has(index)) next.delete(index);
                          else next.add(index);
                          return next;
                        });
                      }}
                    >
                      {emoji}
                    </button>
                  );
                })}
              </div>
              {phase === "failed" ? (
                <p className="cf-grid-error" role="alert">
                  {copy.gridWrong}
                </p>
              ) : null}
              <button
                type="button"
                className="cf-grid-submit"
                onClick={handleGridVerify}
                disabled={selectedCells.size === 0 || phase !== "idle"}
                aria-busy={phase === "checking"}
              >
                {phase === "checking"
                  ? copy.checking
                  : phase === "success"
                    ? copy.success
                    : copy.gridVerify}
              </button>
            </div>
          ) : (
            <div className="cf-turnstile" data-state={phase}>
              <button
                type="button"
                className="cf-turnstile-control"
                onClick={handleVerify}
                disabled={phase !== "idle"}
                aria-label={copy.verify}
                aria-busy={checking}
              >
                {checking ? (
                  <span className="cf-turnstile-spinner" aria-hidden="true" />
                ) : (
                  <span
                    className={cn(
                      "cf-turnstile-box",
                      success && "is-success",
                    )}
                    aria-hidden="true"
                  />
                )}
                <span className="cf-turnstile-label" aria-live="polite">
                  {label}
                </span>
              </button>

              <div className="cf-turnstile-brand" aria-hidden="true">
                <img
                  src="/cloudflare-icon.svg"
                  alt=""
                  className="cf-ts-cloud"
                  draggable={false}
                />
                <img
                  src="/cloudflare-wordmark.svg"
                  alt=""
                  className="cf-ts-word"
                  draggable={false}
                />
                <div className="cf-turnstile-links">
                  <a
                    href={PRIVACY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={-1}
                  >
                    {copy.privacy}
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={HELP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={-1}
                  >
                    {copy.help}
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="cf-footer">
        <p className="cf-ray">
          Cloudflare Ray ID: <code>{rayId}</code>
        </p>
        <p className="cf-footer-right">Performance &amp; security by Cloudflare</p>
      </footer>
    </div>
  );
}

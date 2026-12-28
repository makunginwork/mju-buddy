"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarPlus,
  Camera,
  CheckSquare,
  Clock,
  CloudSun,
  ExternalLink,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
  Wind,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { buildGoogleCalendarUrl } from "@/lib/calendar";
import type { WorkspaceWeatherAndAir } from "@/lib/open-data";
import { getAllBuildings } from "@/lib/rag";
import {
  getLocalizedHolidayName,
  getLocalizedLocationName,
  getLocalizedOpenHours,
  getLocationStatus,
  type ThaiHoliday,
} from "@/lib/time-aware";
import { buildGoogleMapsCoordsUrl } from "@/lib/tram";
import type {
  ActivityRecord,
  BuildingLocation,
  ChatApiResponse,
  ChatMessage,
  StudentTask,
} from "@/types";

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultItem>>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`#>~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function renderInlineBold(line: string, keyPrefix: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-${idx}`} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>;
  });
}

function renderFormattedMessage(text: string): React.ReactNode {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          const content = trimmed.replace(/^[-*•]\s+/, "");
          return (
            <div key={idx} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60"
              />
              <span className="flex-1">
                {renderInlineBold(content, `b-${idx}`)}
              </span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(line, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

function statusPillClass(status: string): string {
  if (status === "open") return "bg-[var(--sheet)] text-[var(--cta-brand)] border border-[var(--rule)]";
  if (status === "closing_soon") return "bg-[var(--sheet)] text-amber-800 border border-[var(--rule)]";
  if (status === "closed") return "bg-[var(--sheet)] text-red-700 border border-[var(--rule)]";
  return "bg-[var(--paper-subtle)] text-[var(--ink-muted)] border border-[var(--rule)]";
}

export function ChatInterface() {
  const { workspaceId, workspaceConfig, role, lang, scope, setScope, roleMeta, ui } =
    useRole();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [buildings, setBuildings] = useState<BuildingLocation[]>(() =>
    getAllBuildings("all", workspaceId)
  );
  const [studentTasks, setStudentTasks] = useState<StudentTask[]>([]);
  const [studentActivities, setStudentActivities] = useState<ActivityRecord[]>([]);
  const [liveWeather, setLiveWeather] = useState<WorkspaceWeatherAndAir | null>(
    null
  );
  const [todayHoliday, setTodayHoliday] = useState<ThaiHoliday | null>(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  const [speechSupported, setSpeechSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const prevContextRef = useRef({ workspaceId, role, lang });

  useEffect(() => {
    const win = window as WindowWithSpeech;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRec));
    setTtsSupported("speechSynthesis" in window);

    const clockTimer = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);

    return () => {
      window.clearInterval(clockTimer);
      recognitionRef.current?.stop();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    setBuildings(getAllBuildings("all", workspaceId));

    fetch(`/api/locations?workspace=${encodeURIComponent(workspaceId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { buildings?: BuildingLocation[] } | null) => {
        if (data?.buildings?.length) {
          setBuildings(data.buildings);
        }
      })
      .catch(() => {
        // Keep static workspace fallback
      });

    fetch(`/api/portal/student?workspace=${encodeURIComponent(workspaceId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            tasks?: StudentTask[];
            activities?: ActivityRecord[];
          } | null
        ) => {
          if (Array.isArray(data?.tasks)) setStudentTasks(data.tasks);
          if (Array.isArray(data?.activities))
            setStudentActivities(data.activities);
        }
      )
      .catch(() => {});

    fetch(`/api/open-data?workspace=${encodeURIComponent(workspaceId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            weather?: WorkspaceWeatherAndAir | null;
            todayHoliday?: ThaiHoliday | null;
          } | null
        ) => {
          if (data?.weather) setLiveWeather(data.weather);
          setTodayHoliday(data?.todayHoliday ?? null);
        }
      )
      .catch(() => {});
  }, [workspaceId]);

  useEffect(() => {
    const prev = prevContextRef.current;
    if (
      prev.workspaceId !== workspaceId ||
      prev.role !== role ||
      prev.lang !== lang
    ) {
      prevContextRef.current = { workspaceId, role, lang };
      setMessages([]);
      setErrorMsg(null);
      recognitionRef.current?.stop();
      setIsListening(false);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        setSpeakingId(null);
      }
    }
  }, [workspaceId, role, lang]);

  useEffect(() => {
    if (messages.length > 0 || isLoading) {
      bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: trimmed,
      createdAt: Date.now(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    try {
      const historyPayload = nextMessages.slice(-10).map((m) => ({
        sender: m.sender,
        text: m.text,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          role,
          lang,
          scope,
          workspaceId,
          history: historyPayload.slice(0, -1),
        }),
      });

      const data = (await res.json()) as Partial<ChatApiResponse> & {
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || ui.chat.connectError);
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "ai",
        text: data.reply || ui.chat.emptyReplyError,
        sources: Array.isArray(data.sources) ? data.sources : [],
        suggestedLocationId: data.suggestedLocationId ?? null,
        cached: Boolean(data.cached),
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : ui.chat.connectError;
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    const win = window as WindowWithSpeech;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg(ui.chat.micUnsupportedError);
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    setErrorMsg(null);
    try {
      const recognition = new SpeechRec();
      recognition.lang = ui.chat.speechTag;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === "not-allowed") {
          setErrorMsg(ui.chat.micPermissionError);
        } else if (event.error !== "aborted") {
          setErrorMsg(ui.chat.micNoSpeechError);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setErrorMsg(ui.chat.micUnsupportedError);
    }
  };

  const toggleSpeak = (msg: ChatMessage) => {
    if (!ttsSupported || !("speechSynthesis" in window)) return;

    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      stripMarkdownForSpeech(msg.text)
    );
    utterance.lang = ui.chat.speechTag;
    utterance.rate = 0.98;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const totalActivityHours = studentActivities.reduce(
    (sum, item) => sum + (typeof item.hours === "number" ? item.hours : 0),
    0
  );
  const nextPendingTask = studentTasks.find((t) => !t.completed);
  const nextTaskGcalUrl = nextPendingTask
    ? buildGoogleCalendarUrl({
        title: nextPendingTask.title,
        dateIso: nextPendingTask.deadlineIso,
        location: nextPendingTask.whereToSubmit,
      })
    : null;

  const isEmptyState = messages.length === 0 && !isLoading;

  const composerForm = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void sendMessage(input);
      }}
      className="rounded-2xl border border-[var(--rule-strong)] bg-[var(--sheet)] p-2 shadow-[var(--shadow-rest)] focus-within:border-[var(--ink)]"
    >
      {isListening && (
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-[var(--paper-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]">
          <span className="h-2 w-2 rounded-full bg-red-600" />
          {ui.chat.listeningBanner}
        </div>
      )}
      <div className="flex items-center gap-2">
        {speechSupported && (
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={
              isListening ? ui.chat.stopVoiceLabel : ui.chat.startVoiceLabel
            }
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
              isListening
                ? "bg-red-600 text-white"
                : "bg-[var(--paper-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {isListening ? (
              <MicOff className="h-5 w-5" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </button>
        )}

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={workspaceConfig.inputPlaceholder[lang]}
          disabled={isLoading}
          className="min-h-[44px] flex-1 bg-transparent px-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:outline-none"
        />

        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          aria-label={ui.chat.sendLabel}
          className="inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--cta-brand)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--cta-brand-hover)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">{ui.chat.sendLabel}</span>
        </button>
      </div>
    </form>
  );

  if (isEmptyState) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 py-4 sm:py-8">
        {/* 3-Second Focused Hero */}
        <section className="space-y-2.5 text-center">
          <div className="flex justify-center">
            <div
              data-testid="home-live-weather-pill"
              className="font-numeric inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[var(--rule)] bg-[var(--sheet)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]"
            >
              <span className="inline-flex items-center gap-1 text-[var(--ink)]">
                <CloudSun className="h-3.5 w-3.5 text-[var(--cta-brand)]" />
                {liveWeather ? `${liveWeather.temperatureC}°C` : "--°C"}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Wind className="h-3.5 w-3.5" />
                PM2.5 {liveWeather ? liveWeather.pm25 : "--"}
                {liveWeather ? ` (${liveWeather.aqiLabel[lang]})` : ""}
              </span>
              {todayHoliday && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-800">
                    {getLocalizedHolidayName(todayHoliday, lang)}
                  </span>
                </>
              )}
            </div>
          </div>
          <h1 className="font-display text-2xl font-bold leading-tight text-[var(--ink)] sm:text-3xl">
            {workspaceConfig.heroTitle[lang]}
          </h1>
          <p className="mx-auto max-w-xl text-sm text-[var(--ink-muted)]">
            {workspaceConfig.heroSubtitle[lang]}
          </p>
        </section>

        {/* Immediate Centered Input Composer */}
        <section>{composerForm}</section>

        {/* 1-Click Popular Questions */}
        <section className="space-y-2.5">
          <p className="text-xs font-semibold text-[var(--ink-muted)]">
            {ui.chat.suggestedLabel}
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {roleMeta.quickActions.map((qa) => (
              <button
                key={qa}
                type="button"
                disabled={isLoading}
                onClick={() => void sendMessage(qa)}
                className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-[var(--rule)] bg-[var(--sheet)] px-3.5 py-2.5 text-left text-xs font-medium text-[var(--ink)] transition hover:border-[var(--rule-strong)] hover:bg-[var(--paper-subtle)] disabled:opacity-50"
              >
                <span className="line-clamp-2">{qa}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-faint)]" />
              </button>
            ))}
          </div>
        </section>

        {/* 2 Calm Secondary Helper Cards (Max 3 Data Points Each) */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Card 1: Snap Sign / Document */}
          <Link
            href="/snap"
            className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] p-4 transition hover:border-[var(--rule-strong)]"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)]">
                <Camera className="h-4 w-4 text-[var(--cta-brand)]" />
                <span>
                  {lang === "en"
                    ? "Sign & Document Scanner"
                    : lang === "zh"
                      ? "泰文告示与菜单拍照翻译"
                      : "มีรูปป้าย เอกสาร หรือเมนู?"}
                </span>
              </div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                {lang === "en"
                  ? "Snap a Thai sign to get steps & calendar reminder"
                  : lang === "zh"
                    ? "拍下泰文内容，一键生成待办与日历"
                    : "ส่งรูปให้สรุปขั้นตอนและเพิ่มลงปฏิทิน"}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cta-brand)]">
              <span>{ui.chat.workspace.studentScanBtn}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          {/* Card 2: Saved Tasks (Workspace-Isolated; MJU Hours Only in mju_campus) */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] p-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)]">
                  <CheckSquare className="h-4 w-4 text-[var(--cta-brand)]" />
                  <span>{ui.chat.workspace.studentTitle}</span>
                </span>
                {workspaceId === "mju_campus" && (
                  <span className="font-numeric rounded-md bg-[var(--paper-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                    {studentActivities.length}/16 • {totalActivityHours}/40h
                  </span>
                )}
              </div>
              <p className="line-clamp-2 text-sm font-semibold text-[var(--ink)]">
                {nextPendingTask
                  ? nextPendingTask.title
                  : lang === "en"
                    ? "No upcoming deadlines saved yet"
                    : lang === "zh"
                      ? "暂无已保存的待办提醒"
                      : "ยังไม่มีนัดหมายที่บันทึกไว้"}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2">
              <Link
                href="/student-portal"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cta-brand)] hover:underline"
              >
                <span>{ui.chat.workspace.studentPortalBtn}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              {nextTaskGcalUrl && (
                <a
                  href={nextTaskGcalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  <span>{ui.chat.workspace.calendarBtn}</span>
                </a>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-190px)] w-full max-w-2xl flex-col gap-4">
      <div className="flex items-center justify-between border-b border-[var(--rule)] pb-2">
        <span className="text-xs font-semibold text-[var(--ink-muted)]">
          {workspaceConfig.name[lang]}
        </span>
        <button
          type="button"
          onClick={() => {
            setMessages([]);
            setErrorMsg(null);
          }}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--sheet)] px-2.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>
            {lang === "en"
              ? "New Question"
              : lang === "zh"
                ? "新对话"
                : "เริ่มคำถามใหม่"}
          </span>
        </button>
      </div>

      {/* Active Conversation Messages */}
      <section aria-live="polite" className="flex flex-1 flex-col gap-3 pb-2">
        {messages.map((msg) => {
          const isUser = msg.sender === "user";
          const suggestedBuilding =
            !isUser && msg.suggestedLocationId
              ? buildings.find((b) => b.id === msg.suggestedLocationId)
              : undefined;
          const statusInfo = suggestedBuilding
            ? getLocationStatus(suggestedBuilding, now, lang)
            : null;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? "rounded-br-sm bg-[var(--cta-brand)] text-white"
                    : "rounded-bl-sm border border-[var(--rule)] bg-[var(--sheet)] text-[var(--ink)]"
                }`}
              >
                <div>{renderFormattedMessage(msg.text)}</div>

                {!isUser && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rule)] pt-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {msg.sources && msg.sources.length > 0 && (
                        <>
                          <BookOpen className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                          {msg.sources.map((src) => (
                            <span
                              key={src}
                              className="rounded-md bg-[var(--paper-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]"
                            >
                              {src}
                            </span>
                          ))}
                        </>
                      )}
                    </div>

                    {ttsSupported && (
                      <button
                        type="button"
                        onClick={() => toggleSpeak(msg)}
                        aria-label={
                          speakingId === msg.id
                            ? ui.chat.stopListenLabel
                            : ui.chat.listenLabel
                        }
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--paper-subtle)]"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <VolumeX className="h-3.5 w-3.5 text-red-600" />
                            <span>{ui.chat.stopListenLabel}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5 text-[var(--cta-brand)]" />
                            <span>{ui.chat.listenLabel}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Calm Suggested Location Card */}
              {suggestedBuilding && (
                <div className="mt-2 w-[92%] rounded-2xl border border-[var(--rule)] bg-[var(--paper-subtle)] p-3.5">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cta-brand)]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p className="text-xs font-bold text-[var(--ink)]">
                          {getLocalizedLocationName(suggestedBuilding, lang)}
                        </p>
                        {statusInfo && (
                          <span
                            suppressHydrationWarning
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusPillClass(
                              statusInfo.status
                            )}`}
                          >
                            <Clock className="h-2.5 w-2.5" />
                            {statusInfo.statusLabel}
                          </span>
                        )}
                      </div>
                      <p className="font-numeric mt-0.5 text-xs text-[var(--ink-muted)]">
                        {ui.chat.openHoursPrefix}:{" "}
                        {getLocalizedOpenHours(suggestedBuilding, lang)} ·{" "}
                        {ui.chat.phonePrefix}: {suggestedBuilding.phone}
                      </p>
                      {suggestedBuilding.temporaryNotice && (
                        <p className="mt-1.5 rounded-lg border border-[var(--rule)] bg-[var(--sheet)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)]">
                          {ui.chat.noticePrefix}: {suggestedBuilding.temporaryNotice}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <Link
                          href={`/map?focus=${suggestedBuilding.id}`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--cta-brand)] px-3 text-xs font-semibold text-white transition hover:bg-[var(--cta-brand-hover)]"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          {ui.chat.viewOnMap}
                        </Link>
                        <a
                          href={buildGoogleMapsCoordsUrl(
                            suggestedBuilding.lat,
                            suggestedBuilding.lng
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet)] px-3 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--paper)]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {ui.chat.openGoogleMaps}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 self-start rounded-2xl rounded-bl-sm border border-[var(--rule)] bg-[var(--sheet)] px-4 py-3 text-sm text-[var(--ink-muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--cta-brand)]" />
            <span>{ui.chat.loadingLabel}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setScope("all");
              }}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-red-300 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              {lang === "en"
                ? "Reset & Try Again"
                : lang === "zh"
                  ? "重置并重试"
                  : "ล้างและลองใหม่"}
            </button>
          </div>
        )}

        <div ref={bottomAnchorRef} />
      </section>

      <div className="sticky bottom-[68px] z-20 md:bottom-4">{composerForm}</div>
    </div>
  );
}

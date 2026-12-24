"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Building2,
  CalendarPlus,
  Camera,
  Clock,
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { buildGoogleCalendarUrl } from "@/lib/calendar";
import { getAllBuildings } from "@/lib/rag";
import {
  getLocalizedLocationName,
  getLocalizedOpenHours,
  getLocationStatus,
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
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70"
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
  if (status === "open") return "bg-emerald-100 text-[#006837]";
  if (status === "closing_soon") return "bg-amber-100 text-amber-900";
  if (status === "closed") return "bg-red-100 text-red-700";
  return "bg-slate-100 text-[#64748B]";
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
  const [staffSummary, setStaffSummary] = useState<{
    docsCount: number;
    pendingCount: number;
    unansweredCount: number;
  }>({ docsCount: 0, pendingCount: 0, unansweredCount: 0 });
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
  const prevRoleLangRef = useRef({ workspaceId, role, lang });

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
        // Fallback to static workspace buildings
      });

    fetch("/api/portal/student")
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

    fetch(`/api/portal/staff?workspace=${encodeURIComponent(workspaceId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            docs?: unknown[];
            pendingSubmissions?: Array<{ status?: string }>;
            analytics?: { unansweredQueries?: unknown[] };
          } | null
        ) => {
          if (!data) return;
          setStaffSummary({
            docsCount: Array.isArray(data.docs) ? data.docs.length : 0,
            pendingCount: Array.isArray(data.pendingSubmissions)
              ? data.pendingSubmissions.filter((s) => s.status === "pending")
                  .length
              : 0,
            unansweredCount: Array.isArray(data.analytics?.unansweredQueries)
              ? data.analytics.unansweredQueries.length
              : 0,
          });
        }
      )
      .catch(() => {});
  }, [workspaceId]);

  useEffect(() => {
    const prev = prevRoleLangRef.current;
    if (
      prev.workspaceId !== workspaceId ||
      prev.role !== role ||
      prev.lang !== lang
    ) {
      prevRoleLangRef.current = { workspaceId, role, lang };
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
    bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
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
    if (!SpeechRec) return;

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
        if (event.error === "not-allowed") {
          setErrorMsg(ui.chat.micPermissionError);
        } else if (event.error !== "aborted") {
          setErrorMsg(ui.chat.micNoSpeechError);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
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
  const visibleWorkspaceLocations = buildings
    .filter((b) => scope === "all" || (b.zone ?? "campus") === scope)
    .slice(0, 3);

  return (
    <div className="flex min-h-[calc(100dvh-204px)] flex-col gap-3 p-4">
      {/* Role-Differentiated Action Workspace */}
      <section className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
        {role === "student" && (
          <div data-testid="workspace-student" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#006837]" />
                <p className="text-xs font-bold text-[#006837]">
                  {ui.chat.workspace.studentTitle}
                </p>
              </div>
              <span className="rounded-full bg-[#FDB913]/25 px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                {ui.chat.workspace.studentActivities} {studentActivities.length}/16 •{" "}
                {totalActivityHours}/40h
              </span>
            </div>

            {nextPendingTask && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-50/80 px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-[#92400E]">
                    {ui.chat.workspace.studentNextTask}
                  </p>
                  <p className="truncate font-bold text-[#0F172A]">
                    {nextPendingTask.title}
                  </p>
                </div>
                {nextTaskGcalUrl && (
                  <a
                    href={nextTaskGcalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-[#FDB913] px-2.5 py-1 text-[11px] font-bold text-[#0F172A]"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    {ui.chat.workspace.calendarBtn}
                  </a>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/snap"
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#006837] px-2.5 py-2 text-center text-xs font-semibold text-white"
              >
                <Camera className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{ui.chat.workspace.studentScanBtn}</span>
              </Link>
              <Link
                href="/student-portal"
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#006837]/30 bg-emerald-50 px-2.5 py-2 text-center text-xs font-semibold text-[#006837]"
              >
                <span className="truncate">{ui.chat.workspace.studentPortalBtn}</span>
              </Link>
            </div>
          </div>
        )}

        {role === "staff" && (
          <div data-testid="workspace-staff" className="space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#006837]" />
              <p className="text-xs font-bold text-[#006837]">
                {ui.chat.workspace.staffTitle}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#F8FAFC] p-2">
                <p className="text-sm font-bold text-[#006837]">
                  {staffSummary.docsCount}
                </p>
                <p className="text-[10px] text-[#64748B]">
                  {ui.chat.workspace.staffDocs}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50/70 p-2">
                <p className="text-sm font-bold text-amber-700">
                  {staffSummary.pendingCount}
                </p>
                <p className="text-[10px] text-[#64748B]">
                  {ui.chat.workspace.staffQueue}
                </p>
              </div>
              <div className="rounded-xl bg-rose-50/70 p-2">
                <p className="text-sm font-bold text-rose-700">
                  {staffSummary.unansweredCount}
                </p>
                <p className="text-[10px] text-[#64748B]">
                  {ui.chat.workspace.staffGaps}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/staff-portal"
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#006837] px-2.5 py-2 text-center text-xs font-semibold text-white"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{ui.chat.workspace.staffIngestBtn}</span>
              </Link>
              <Link
                href="/staff-portal?tab=buildings"
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#006837]/30 bg-emerald-50 px-2.5 py-2 text-center text-xs font-semibold text-[#006837]"
              >
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{ui.chat.workspace.staffOpsBtn}</span>
              </Link>
            </div>
          </div>
        )}

        {role === "visitor" && (
          <div data-testid="workspace-visitor" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#006837]" />
                <p className="text-xs font-bold text-[#006837]">
                  {ui.chat.workspace.visitorTitle}
                </p>
              </div>
            </div>

            {/* Compact Area Pack Switcher inside Visitor Mode */}
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
              {ui.scopeOptions.map((opt) => {
                const active = scope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`scope-${opt.id}`}
                    onClick={() => setScope(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[32px] rounded-lg px-1.5 text-[11px] font-semibold transition ${
                      active
                        ? "bg-[#006837] text-white shadow-sm"
                        : "text-[#475569] hover:bg-white/70"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              {visibleWorkspaceLocations.map((loc) => {
                const st = getLocationStatus(loc, now, lang);
                return (
                  <Link
                    key={loc.id}
                    href={`/map?focus=${loc.id}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-[#F8FAFC] px-2.5 py-1.5 text-xs hover:border-[#006837]/40"
                  >
                    <span className="truncate font-semibold text-[#0F172A]">
                      {getLocalizedLocationName(loc, lang)}
                    </span>
                    <span
                      suppressHydrationWarning
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusPillClass(
                        st.status
                      )}`}
                    >
                      {st.statusLabel}
                    </span>
                  </Link>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/snap"
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#FDB913] px-2.5 py-2 text-center text-xs font-bold text-[#0F172A]"
              >
                <Camera className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{ui.chat.workspace.visitorSnapSignBtn}</span>
              </Link>
              <Link
                href="/map"
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#006837]/30 bg-emerald-50 px-2.5 py-2 text-center text-xs font-semibold text-[#006837]"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{ui.chat.workspace.visitorMapBtn}</span>
              </Link>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="mt-3 border-t border-slate-100 pt-3">
          <p className="mb-2 text-xs font-medium text-[#64748B]">
            {ui.chat.suggestedLabel}
            {roleMeta.shortLabel}
          </p>
          <div key={`${role}-${lang}-${scope}`} className="flex flex-wrap gap-2">
            {roleMeta.quickActions.map((qa) => (
              <button
                key={qa}
                type="button"
                disabled={isLoading}
                onClick={() => void sendMessage(qa)}
                className="min-h-[44px] rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-left text-xs font-medium text-[#006837] transition hover:border-[#006837] hover:bg-emerald-100 active:scale-[0.99] disabled:opacity-50"
              >
                {qa}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Message List */}
      <section aria-live="polite" className="flex flex-1 flex-col gap-3 pb-2">
        {messages.length === 0 && !isLoading && (
          <div
            data-testid="chat-welcome-state"
            className="rounded-2xl rounded-bl-sm border border-emerald-100 bg-white px-4 py-3 text-sm leading-relaxed text-[#0F172A] shadow-sm"
          >
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#006837]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {ui.chat.welcomeLabel} • {roleMeta.label}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#334155]">
              {roleMeta.greeting}
            </p>
          </div>
        )}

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
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                  isUser
                    ? "rounded-br-sm bg-[#006837] text-white"
                    : "rounded-bl-sm border border-slate-200 bg-white text-[#0F172A]"
                }`}
              >
                <div>{renderFormattedMessage(msg.text)}</div>

                {/* AI Source Pills, Cache Indicator & TTS */}
                {!isUser && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {msg.cached && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#006837]">
                          <Zap className="h-3 w-3" />
                          {ui.chat.fastCacheLabel}
                        </span>
                      )}
                      {msg.sources && msg.sources.length > 0 && (
                        <>
                          <BookOpen className="h-3.5 w-3.5 text-[#006837]" />
                          {msg.sources.map((src) => (
                            <span
                              key={src}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#64748B]"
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
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#0F172A] transition hover:bg-slate-100"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <VolumeX className="h-3.5 w-3.5 text-red-600" />
                            <span>{ui.chat.stopListenLabel}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5 text-[#006837]" />
                            <span>{ui.chat.listenLabel}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Time-Aware Suggested Building Card */}
              {suggestedBuilding && (
                <div className="mt-2 w-[90%] rounded-2xl border border-[#FDB913]/60 bg-amber-50/70 p-3 shadow-sm">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#006837]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p className="text-xs font-bold text-[#0F172A]">
                          {getLocalizedLocationName(suggestedBuilding, lang)}
                        </p>
                        {statusInfo && (
                          <span
                            suppressHydrationWarning
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusPillClass(
                              statusInfo.status
                            )}`}
                          >
                            <Clock className="h-2.5 w-2.5" />
                            {statusInfo.statusLabel}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {ui.chat.openHoursPrefix}:{" "}
                        {getLocalizedOpenHours(suggestedBuilding, lang)} |{" "}
                        {ui.chat.phonePrefix}: {suggestedBuilding.phone}
                      </p>
                      {suggestedBuilding.temporaryNotice && (
                        <p className="mt-1 rounded-lg bg-white/80 px-2 py-1 text-[11px] font-medium text-amber-900">
                          {ui.chat.noticePrefix}: {suggestedBuilding.temporaryNotice}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Link
                          href={`/map?focus=${suggestedBuilding.id}`}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#006837] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#00522B]"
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
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-50"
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
          <div className="flex items-center gap-2 self-start rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3 text-sm text-[#64748B] shadow-sm">
            <Loader2 className="h-4 w-4 animate-spin text-[#006837]" />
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
              {lang === "en" ? "Reset & Try Again" : lang === "zh" ? "重置并重试" : "ล้างและลองใหม่"}
            </button>
          </div>
        )}

        <div ref={bottomAnchorRef} />
      </section>

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="sticky bottom-[68px] z-20 rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] p-2 shadow-sm md:bottom-4"
      >
        <div className="mb-1 flex items-center justify-between px-2 text-[11px] text-[var(--ink-faint)]">
          <span className="truncate font-medium">
            {workspaceConfig.name[lang]} · {roleMeta.shortLabel}
          </span>
          <span className="font-numeric shrink-0">UTC+7</span>
        </div>
        {isListening && (
          <div className="mb-2 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-red-500" />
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
                  ? "bg-red-600 text-white shadow-sm"
                  : "bg-slate-100 text-[#006837] hover:bg-emerald-50"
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
            placeholder={ui.chat.inputPlaceholder}
            disabled={isLoading}
            className="min-h-[44px] flex-1 bg-transparent px-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
          />

          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label={ui.chat.sendLabel}
            className="flex h-11 min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl bg-[#006837] px-3 text-sm font-semibold text-white transition hover:bg-[#00522B] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

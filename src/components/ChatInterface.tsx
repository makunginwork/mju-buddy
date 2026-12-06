"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ExternalLink,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { getBuildingById } from "@/lib/rag";
import { buildGoogleMapsCoordsUrl } from "@/lib/tram";
import type { ChatApiResponse, ChatMessage } from "@/types";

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
              <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
              <span className="flex-1">{renderInlineBold(content, `b-${idx}`)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(line, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

export function ChatInterface() {
  const { role, roleMeta } = useRole();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [speechSupported, setSpeechSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const win = window as WindowWithSpeech;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRec));
    setTtsSupported("speechSynthesis" in window);

    return () => {
      recognitionRef.current?.stop();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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
          history: historyPayload.slice(0, -1),
        }),
      });

      const data = (await res.json()) as Partial<ChatApiResponse> & {
        error?: string;
      };

      if (!res.ok) {
        throw new Error(
          data.error || "ไม่สามารถเชื่อมต่อผู้ช่วย AI ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง"
        );
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "ai",
        text: data.reply || "ขออภัยครับ ไม่สามารถสร้างคำตอบได้ในขณะนี้",
        sources: Array.isArray(data.sources) ? data.sources : [],
        suggestedLocationId: data.suggestedLocationId ?? null,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง";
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
      recognition.lang = "th-TH";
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
          setErrorMsg("กรุณาอนุญาตการใช้งานไมโครโฟนในเบราว์เซอร์เพื่อพูดถามครับ");
        } else if (event.error !== "aborted") {
          setErrorMsg("ไม่ได้ยินเสียงชัดเจน ลองกดไมโครโฟนและพูดใหม่อีกครั้งนะครับ");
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
      setErrorMsg("เบราว์เซอร์นี้ยังไม่รองรับการรับเสียง กรุณาพิมพ์ข้อความแทนนะครับ");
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
    utterance.lang = "th-TH";
    utterance.rate = 0.98;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="flex min-h-[calc(100dvh-204px)] flex-col gap-3 p-4">
      {/* Welcome / Role Card */}
      <section className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#006837]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#006837]">
              โหมดปัจจุบัน: {roleMeta.label}
            </p>
            <p className="text-sm leading-relaxed text-[#0F172A]">
              {roleMeta.greeting}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-3">
          <p className="mb-2 text-xs font-medium text-[#64748B]">
            คำถามแนะนำสำหรับ{roleMeta.shortLabel}
          </p>
          <div className="flex flex-wrap gap-2">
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
        {messages.map((msg) => {
          const isUser = msg.sender === "user";
          const suggestedBuilding =
            !isUser && msg.suggestedLocationId
              ? getBuildingById(msg.suggestedLocationId)
              : undefined;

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

                {/* AI Source Pills & TTS */}
                {!isUser && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <div className="flex flex-wrap items-center gap-1.5">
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
                            ? "หยุดอ่านออกเสียง"
                            : "ฟังคำตอบออกเสียง"
                        }
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#0F172A] transition hover:bg-slate-100"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <VolumeX className="h-3.5 w-3.5 text-red-600" />
                            <span>หยุดฟัง</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5 text-[#006837]" />
                            <span>ฟังเสียง</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Suggested Building Action Card */}
              {suggestedBuilding && (
                <div className="mt-2 w-[90%] rounded-2xl border border-[#FDB913]/60 bg-amber-50/70 p-3 shadow-sm">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#006837]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#0F172A]">
                        {suggestedBuilding.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        เปิดทำการ: {suggestedBuilding.openHours} | โทร:{" "}
                        {suggestedBuilding.phone}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Link
                          href={`/map?focus=${suggestedBuilding.id}`}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#006837] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#00522B]"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          ดูบนแผนที่รถราง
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
                          นำทาง Google Maps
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
            <span>MJU Buddy กำลังค้นหาข้อมูลจากเอกสารแม่โจ้...</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
          >
            {errorMsg}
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
        className="sticky bottom-[76px] z-20 rounded-2xl border border-slate-200 bg-white p-2 shadow-md"
      >
        {isListening && (
          <div className="mb-2 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-red-500" />
            กำลังฟังเสียง... พูดภาษาไทยหรือคำเมืองได้เลย
          </div>
        )}
        <div className="flex items-center gap-2">
          {speechSupported && (
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={isListening ? "หยุดฟังเสียง" : "พูดด้วยไมโครโฟน"}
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
            placeholder={
              role === "visitor"
                ? "พิมพ์หรืออู้คำเมืองถามทางได้เลยเจ้า..."
                : "พิมพ์คำถามเกี่ยวกับ ม.แม่โจ้..."
            }
            disabled={isLoading}
            className="min-h-[44px] flex-1 bg-transparent px-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
          />

          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label="ส่งข้อความ"
            className="flex h-11 min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl bg-[#006837] px-3 text-sm font-semibold text-white transition hover:bg-[#00522B] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

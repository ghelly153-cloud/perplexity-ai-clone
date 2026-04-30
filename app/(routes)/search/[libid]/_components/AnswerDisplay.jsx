"use client";
import React, { useState, useEffect, useRef } from "react";
import { supabase } from "@/services/supabase";
import { useParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import {
  Copy,
  Check,
  BookmarkPlus,
  BookmarkCheck,
  Share2,
  FileText,
  Mail,
  Baby,
  BrainCircuit,
  Link2,
  LayoutList,
  Calendar,
  Heart,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

/* ─────────────────────────────────────────
   HELPER: Odometer digit (reading time)
───────────────────────────────────────── */
function OdometerDigit({ value }) {
  return (
    <span
      className="inline-block overflow-hidden"
      style={{ height: "1.2em", verticalAlign: "bottom" }}
    >
      <span
        key={value}
        style={{
          animation: "odometerUp 0.5s cubic-bezier(0.16,1,0.3,1) forwards",
        }}
        className="inline-block"
      >
        {value}
      </span>
    </span>
  );
}

/* ─────────────────────────────────────────
   HELPER: Confetti burst
───────────────────────────────────────── */
function ConfettiBurst({ active }) {
  const colors = [
    "#14b8a6",
    "#f59e0b",
    "#ec4899",
    "#6366f1",
    "#22c55e",
    "#f97316",
  ];
  if (!active) return null;
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
      {Array.from({ length: 24 }).map((_, i) => (
        <div
          key={i}
          className="confetti-piece"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 40}%`,
            background: colors[i % colors.length],
            animationDelay: `${Math.random() * 0.4}s`,
            animationDuration: `${0.6 + Math.random() * 0.5}s`,
            borderRadius: Math.random() > 0.5 ? "50%" : "2px",
          }}
        />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────
   HELPER: Trust badge ring around favicon
───────────────────────────────────────── */
function TrustRing({ url }) {
  const trusted = [
    "wikipedia.org",
    "bbc.com",
    "bbc.co.uk",
    "reuters.com",
    "nature.com",
    ".gov",
    ".edu",
    "britannica.com",
    "who.int",
    "un.org",
  ];
  const medium = [
    "medium.com",
    "forbes.com",
    "techcrunch.com",
    "theguardian.com",
    "nytimes.com",
    "ndtv.com",
    "indianexpress.com",
  ];
  let ringColor = "#ef4444"; // red = unknown
  try {
    const host = new URL(url).hostname;
    if (trusted.some((d) => host.includes(d))) ringColor = "#22c55e";
    else if (medium.some((d) => host.includes(d))) ringColor = "#f59e0b";
  } catch {}
  return (
    <div className="relative flex-shrink-0" style={{ width: 24, height: 24 }}>
      <svg
        viewBox="0 0 24 24"
        className="absolute inset-0 w-full h-full"
        style={{ zIndex: 1 }}
      >
        <circle
          cx="12"
          cy="12"
          r="11"
          fill="none"
          stroke={ringColor}
          strokeWidth="2.5"
          opacity="0.85"
        />
      </svg>
      <img
        src={`https://www.google.com/s2/favicons?domain=${url}&sz=64`}
        width={16}
        height={16}
        className="absolute"
        style={{ top: 4, left: 4, zIndex: 2 }}
        alt=""
      />
    </div>
  );
}

/* ─────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────── */
function AnswerDisplay({
  searchResult,
  aiResponse,
  onRelatedSearch,
  language = "English",
}) {
  const webResult = searchResult?.results;
  const { libid } = useParams();
  const { user } = useUser();

  /* --- state --- */
  const [copied, setCopied] = useState(false);
  const [copyRipple, setCopyRipple] = useState(false);
  const [eli5, setEli5] = useState(false);
  const [eli5Text, setEli5Text] = useState("");
  const [eli5Loading, setEli5Loading] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [userAnswers, setUserAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [related, setRelated] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [flashcards, setFlashcards] = useState(null);
  const [flashLoading, setFlashLoading] = useState(false);
  const [flashIndex, setFlashIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [heartBurst, setHeartBurst] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [timeline, setTimeline] = useState(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineVisible, setTimelineVisible] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [tocHeadings, setTocHeadings] = useState([]);
  const [odometerVal, setOdometerVal] = useState(0);
  const [highlightedWord, setHighlightedWord] = useState(null);
  const [highlightPopup, setHighlightPopup] = useState({
    x: 0,
    y: 0,
    word: "",
  });
  const answerRef = useRef(null);

  /* --- derived --- */
  const confidence = Math.min(95, 60 + (webResult?.length || 0) * 4);
  const readingTime = aiResponse
    ? Math.max(1, Math.ceil(aiResponse.split(" ").length / 200))
    : 0;

  /* --- reading time odometer --- */
  useEffect(() => {
    if (!readingTime) return;
    let current = 0;
    const step = () => {
      current++;
      setOdometerVal(current);
      if (current < readingTime) setTimeout(step, 120);
    };
    setTimeout(step, 300);
  }, [readingTime]);

  /* --- extract TOC headings from aiResponse --- */
  useEffect(() => {
    if (!aiResponse) return;
    const lines = aiResponse.split("\n");
    const heads = lines
      .filter((l) => /^#{1,3} /.test(l))
      .map((l) => ({
        level: l.match(/^(#{1,3})/)[1].length,
        text: l.replace(/^#{1,3} /, "").trim(),
        id: l
          .replace(/^#{1,3} /, "")
          .trim()
          .toLowerCase()
          .replace(/\s+/g, "-"),
      }));
    setTocHeadings(heads);
  }, [aiResponse]);

  /* --- timeline reveal on mount --- */
  useEffect(() => {
    if (timeline) setTimeout(() => setTimelineVisible(true), 100);
    else setTimelineVisible(false);
  }, [timeline]);

  /* --- getTrustScore --- */
  const getTrustScore = (url) => {
    const trusted = [
      "wikipedia.org",
      "bbc.com",
      "bbc.co.uk",
      "reuters.com",
      "nature.com",
      ".gov",
      ".edu",
      "britannica.com",
      "who.int",
      "un.org",
    ];
    const medium = [
      "medium.com",
      "forbes.com",
      "techcrunch.com",
      "theguardian.com",
      "nytimes.com",
      "ndtv.com",
      "indianexpress.com",
    ];
    try {
      const host = new URL(url).hostname;
      if (trusted.some((d) => host.includes(d)))
        return {
          label: "✅ Trusted",
          color:
            "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400",
        };
      if (medium.some((d) => host.includes(d)))
        return {
          label: "🟡 Reliable",
          color:
            "bg-yellow-100 text-yellow-700 dark:bg-yellow-950/50 dark:text-yellow-400",
        };
      return {
        label: "🔴 Unknown",
        color: "bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400",
      };
    } catch {
      return { label: "🔴 Unknown", color: "bg-red-100 text-red-600" };
    }
  };

  /* --- formatAnswer with heading IDs --- */
  const formatAnswer = (text) => {
    if (!text) return null;
    return text
      .replace(
        /^# (.*)/gm,
        (_, t) =>
          `<h2 id="${t.toLowerCase().replace(/\s+/g, "-")}" class="font-bold text-xl mt-5 mb-2 scroll-mt-4">${t}</h2>`,
      )
      .replace(
        /^## (.*)/gm,
        (_, t) =>
          `<h3 id="${t.toLowerCase().replace(/\s+/g, "-")}" class="font-bold text-lg mt-4 mb-1 scroll-mt-4">${t}</h3>`,
      )
      .replace(
        /^### (.*)/gm,
        (_, t) =>
          `<h4 id="${t.toLowerCase().replace(/\s+/g, "-")}" class="font-bold text-base mt-3 mb-1 scroll-mt-4">${t}</h4>`,
      )
      .replace(
        /^#### (.*)/gm,
        (_, t) =>
          `<h5 id="${t.toLowerCase().replace(/\s+/g, "-")}" class="font-semibold text-sm mt-2 mb-1 scroll-mt-4">${t}</h5>`,
      )
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/^\* (.*)/gm, '<li class="ml-4 list-disc">$1</li>')
      .replace(/\n/g, "<br/>");
  };

  /* --- handlers --- */
  const handleCopy = () => {
    navigator.clipboard.writeText(aiResponse || "");
    setCopied(true);
    setCopyRipple(true);
    setTimeout(() => setCopied(false), 2000);
    setTimeout(() => setCopyRipple(false), 700);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Search Result", url });
        return;
      } catch {}
    }
    navigator.clipboard.writeText(url);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  };

  const handleBookmark = async () => {
    if (bookmarked) {
      setBookmarked(false);
      return;
    }
    setHeartBurst(true);
    setTimeout(() => setHeartBurst(false), 500);
    const result = await supabase.from("Bookmarks").insert([
      {
        libid,
        useremail: user?.primaryEmailAddress?.emailAddress ?? "",
        searchinput: aiResponse?.slice(0, 300),
      },
    ]);
    if (!result.error) setBookmarked(true);
  };

  const handleExportPDF = async () => {
    if (language === "English") {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth(),
        pageH = doc.internal.pageSize.getHeight(),
        margin = 16,
        maxW = pageW - margin * 2;
      let y = 20;
      const addText = (text, size, isBold = false, color = [17, 17, 17]) => {
        doc.setFontSize(size);
        doc.setFont("helvetica", isBold ? "bold" : "normal");
        doc.setTextColor(...color);
        doc.splitTextToSize(String(text), maxW).forEach((line) => {
          if (y > pageH - margin) {
            doc.addPage();
            y = margin;
          }
          doc.text(line, margin, y);
          y += size * 0.45;
        });
        y += 3;
      };
      const clean = (t) =>
        t.replace(/\*\*(.*?)\*\*/g, "$1").replace(/[^\x00-\x7F]/g, "");
      addText("Search Result", 18, true);
      doc.line(margin, y, pageW - margin, y);
      y += 6;
      (aiResponse || "").split("\n").forEach((line) => {
        if (line.startsWith("#### "))
          addText(clean(line.replace("#### ", "")), 11, true);
        else if (line.startsWith("### "))
          addText(clean(line.replace("### ", "")), 12, true);
        else if (line.startsWith("## "))
          addText(clean(line.replace("## ", "")), 13, true);
        else if (line.startsWith("# "))
          addText(clean(line.replace("# ", "")), 14, true);
        else if (line.startsWith("* ") || line.startsWith("- "))
          addText("• " + clean(line.replace(/^[*-] /, "")), 10);
        else if (line.trim() === "") y += 3;
        else addText(clean(line), 10);
      });
      if (webResult?.length) {
        y += 4;
        doc.line(margin, y, pageW - margin, y);
        y += 6;
        addText("Sources", 13, true);
        webResult.slice(0, 6).forEach((s, i) => {
          addText(`${i + 1}. ${clean(s.title || "")}`, 10, true);
          addText(s.url, 9, false, [80, 80, 200]);
          y += 1;
        });
      }
      doc.save("search-result.pdf");
    } else {
      const w = window.open("", "_blank");
      w.document.write(
        `<html><head><title>Search Result</title><meta charset="UTF-8"><style>body{font-family:Arial,sans-serif;padding:30px;max-width:800px;margin:auto;line-height:1.6}</style></head><body><h1>Search Result</h1><hr/>${formatAnswer(aiResponse) || ""}${
          webResult?.length
            ? `<hr/><h3>Sources</h3>${webResult
                .slice(0, 6)
                .map(
                  (s, i) =>
                    `<p>${i + 1}. <strong>${s.title}</strong><br/><a href="${s.url}">${s.url}</a></p>`,
                )
                .join("")}`
            : ""
        }</body></html>`,
      );
      w.document.close();
      w.print();
    }
  };

  const handleEmailSummary = async () => {
    const email = prompt("Enter your email:");
    if (!email) return;
    try {
      await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, subject: "Search Summary", aiResponse }),
      });
      alert("✅ Email sent!");
    } catch {
      alert("❌ Failed to send email.");
    }
  };

  const groqFetch = (content, max_tokens) =>
    fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.NEXT_PUBLIC_GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content }],
        max_tokens,
      }),
    });

  const handleEli5 = async () => {
    if (eli5Text) {
      setEli5(!eli5);
      return;
    }
    setEli5Loading(true);
    try {
      const data = await (
        await groqFetch(
          `Explain this to a 5-year-old in simple fun language:\n${aiResponse?.slice(0, 500)}`,
          300,
        )
      ).json();
      setEli5Text(data?.choices?.[0]?.message?.content || "");
      setEli5(true);
    } catch (e) {
      console.log(e);
    }
    setEli5Loading(false);
  };

  const handleQuiz = async () => {
    if (quiz) {
      setQuiz(null);
      setUserAnswers({});
      setSubmitted(false);
      setConfetti(false);
      return;
    }
    setQuizLoading(true);
    try {
      const data = await (
        await groqFetch(
          `Based on this content, generate exactly 6 MCQ questions. Return ONLY a valid JSON array. The "answer" field MUST be the full option text copied exactly from the options array, never a letter.\nExample: [{"q":"question","options":["Option1","Option2","Option3","Option4"],"answer":"Option2"}]\nContent: ${aiResponse?.slice(0, 800)}`,
          800,
        )
      ).json();
      const raw = JSON.parse(
        data?.choices?.[0]?.message?.content
          ?.replace(/```json|```/g, "")
          .trim(),
      );
      const normalized = raw.map((q) => ({
        ...q,
        answer:
          q.answer.length === 1 && "ABCD".includes(q.answer.toUpperCase())
            ? q.options["ABCD".indexOf(q.answer.toUpperCase())]
            : q.answer,
      }));
      setQuiz(normalized);
    } catch (e) {
      console.log(e);
    }
    setQuizLoading(false);
  };

  const handleRelated = async () => {
    if (related.length) {
      setRelated([]);
      return;
    }
    setRelatedLoading(true);
    try {
      const data = await (
        await groqFetch(
          `Generate 4 short related questions. Return ONLY JSON array: ["q1","q2","q3","q4"]\nContent: ${aiResponse?.slice(0, 400)}`,
          200,
        )
      ).json();
      setRelated(
        JSON.parse(
          data?.choices?.[0]?.message?.content
            ?.replace(/```json|```/g, "")
            .trim(),
        ),
      );
    } catch (e) {
      console.log(e);
    }
    setRelatedLoading(false);
  };

  const handleFlashcards = async () => {
    if (flashcards) {
      setFlashcards(null);
      setFlashIndex(0);
      setFlipped(false);
      return;
    }
    setFlashLoading(true);
    try {
      const data = await (
        await groqFetch(
          `Generate 5 study flashcards. Return ONLY valid JSON array:\n[{"q":"question","a":"answer"}]\nContent: ${aiResponse?.slice(0, 800)}`,
          600,
        )
      ).json();
      setFlashcards(
        JSON.parse(
          data?.choices?.[0]?.message?.content
            ?.replace(/```json|```/g, "")
            .trim(),
        ),
      );
      setFlashIndex(0);
      setFlipped(false);
    } catch (e) {
      console.log(e);
    }
    setFlashLoading(false);
  };

  const handleTimeline = async () => {
    if (timeline) {
      setTimeline(null);
      return;
    }
    setTimelineLoading(true);
    try {
      const data = await (
        await groqFetch(
          `Extract key historical events with dates from this content. Return ONLY valid JSON array:\n[{"year":"1947","event":"Description"}]\nContent: ${aiResponse?.slice(0, 600)}`,
          400,
        )
      ).json();
      setTimeline(
        JSON.parse(
          data?.choices?.[0]?.message?.content
            ?.replace(/```json|```/g, "")
            .trim(),
        ),
      );
    } catch (e) {
      console.log(e);
    }
    setTimelineLoading(false);
  };

  const handleQuizSubmit = () => {
    setSubmitted(true);
    setConfetti(true);
    setTimeout(() => setConfetti(false), 1500);
  };

  const getScore = () =>
    quiz?.filter(
      (q, i) =>
        userAnswers[i]?.trim().toLowerCase() === q.answer?.trim().toLowerCase(),
    ).length || 0;

  /* ─── icon button pill ─── */
  const ActionBtn = ({
    onClick,
    disabled,
    icon: Icon,
    label,
    active,
    activeLabel,
  }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={`group flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-all duration-200 font-medium shadow-sm
        ${
          active
            ? "bg-teal-500 text-white border-teal-500 shadow-teal-500/30"
            : "border-border bg-background hover:bg-accent hover:border-teal-300 hover:text-teal-600 dark:hover:border-teal-700 dark:hover:text-teal-400"
        }
        disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      {disabled ? (
        <span className="animate-spin text-base">⏳</span>
      ) : (
        <Icon className="w-3.5 h-3.5 flex-shrink-0" />
      )}
      <span>{active && activeLabel ? activeLabel : label}</span>
    </button>
  );

  return (
    <div>
      {/* ── Source cards grid ── */}
      <div className="grid grid-cols-3 gap-3 mt-4">
        {webResult?.slice(0, 6).map((item, index) => {
          const cleanDesc = (item.description || item.content || "")
            .replace(/#{1,4}/g, "")
            .replace(/\*\*/g, "")
            .trim();
          const trust = getTrustScore(item.url);
          return (
            <a
              key={index}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col gap-2 p-3 bg-card border border-border rounded-xl
                hover:border-teal-300/50 dark:hover:border-teal-700/50 hover:shadow-md
                hover:shadow-teal-500/5 hover:-translate-y-0.5 transition-all duration-200"
            >
              <div className="flex items-center gap-2 flex-wrap">
                {/* Trust ring around favicon */}
                <TrustRing url={item.url} />
                <span className="text-xs text-muted-foreground truncate flex-1">
                  {new URL(item.url).hostname}
                </span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium shrink-0 ${trust.color}`}
                >
                  {trust.label}
                </span>
              </div>
              <p className="text-xs text-foreground/70 line-clamp-2">
                {cleanDesc}
              </p>
            </a>
          );
        })}
      </div>

      {/* ── Answer section ── */}
      {aiResponse ? (
        <div className="mt-6">
          {/* Confidence + reading time odometer */}
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <span className="text-xs text-muted-foreground">Confidence</span>
            <div className="flex-1 bg-muted rounded-full h-2 max-w-xs overflow-hidden">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-red-400 via-amber-400 to-teal-500 transition-all duration-700"
                style={{ width: `${confidence}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-teal-600 dark:text-teal-400">
              {confidence}%
            </span>
            <span className="text-xs text-muted-foreground ml-4 font-medium tabular-nums">
              📖 ~<OdometerDigit value={odometerVal} /> min read
            </span>
            {/* TOC toggle */}
            {tocHeadings.length > 0 && (
              <button
                onClick={() => setTocOpen(!tocOpen)}
                className="ml-auto text-xs px-2.5 py-1 rounded-full border border-border hover:border-teal-300 hover:text-teal-600 transition-all duration-200 flex items-center gap-1"
              >
                <LayoutList className="w-3 h-3" />
                Contents
              </button>
            )}
          </div>

          {/* Floating TOC */}
          {tocOpen && tocHeadings.length > 0 && (
            <div className="mb-4 p-3 border border-border rounded-xl bg-card/80 backdrop-blur-sm animate-slide-open shadow-md">
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                Table of Contents
              </p>
              <ol className="space-y-1">
                {tocHeadings.map((h, i) => (
                  <li
                    key={i}
                    style={{ paddingLeft: `${(h.level - 1) * 12}px` }}
                  >
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setTocOpen(false);
                        document
                          .getElementById(h.id)
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="text-xs text-teal-600 dark:text-teal-400 hover:underline"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Glassmorphism answer card */}
          <div
            ref={answerRef}
            className="relative p-5 glass border border-white/20 dark:border-white/5 rounded-2xl text-sm
              shadow-lg shadow-black/5 dark:shadow-black/30 dark:text-foreground leading-relaxed answer-glow
              animate-fade-in-up"
            dangerouslySetInnerHTML={{
              __html: formatAnswer(eli5 ? eli5Text : aiResponse),
            }}
          />

          {/* ── Action buttons (icon + label pill row) ── */}
          <div className="flex gap-2 mt-3 flex-wrap">
            {/* Copy with ripple */}
            <button
              onClick={handleCopy}
              className="relative overflow-hidden group flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-border bg-background hover:bg-accent hover:border-teal-300 hover:text-teal-600 dark:hover:border-teal-700 dark:hover:text-teal-400 transition-all duration-200 font-medium shadow-sm"
            >
              {copyRipple && <span className="ripple-ring" />}
              {copied ? (
                <Check className="w-3.5 h-3.5 text-green-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? "Copied!" : "Copy"}</span>
            </button>

            <ActionBtn
              onClick={handleEli5}
              disabled={eli5Loading}
              icon={Baby}
              label="ELI5"
              active={eli5}
              activeLabel="Original"
            />
            <ActionBtn
              onClick={handleQuiz}
              disabled={quizLoading}
              icon={BrainCircuit}
              label="Quiz Me"
              active={!!quiz}
              activeLabel="Close Quiz"
            />
            <ActionBtn
              onClick={handleRelated}
              disabled={relatedLoading}
              icon={Link2}
              label="Related"
              active={related.length > 0}
              activeLabel="Hide"
            />
            <ActionBtn
              onClick={handleFlashcards}
              disabled={flashLoading}
              icon={LayoutList}
              label="Flashcards"
              active={!!flashcards}
              activeLabel="Close Cards"
            />
            <ActionBtn
              onClick={handleTimeline}
              disabled={timelineLoading}
              icon={Calendar}
              label="Timeline"
              active={!!timeline}
              activeLabel="Close Timeline"
            />
            <ActionBtn
              onClick={handleExportPDF}
              disabled={false}
              icon={FileText}
              label="Export PDF"
            />
            <ActionBtn
              onClick={handleEmailSummary}
              disabled={false}
              icon={Mail}
              label="Email"
            />

            {/* Share */}
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-border bg-background hover:bg-accent hover:border-teal-300 hover:text-teal-600 dark:hover:border-teal-700 dark:hover:text-teal-400 transition-all duration-200 font-medium shadow-sm"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{shareCopied ? "Link Copied!" : "Share"}</span>
            </button>

            {/* Bookmark heart burst */}
            <button
              onClick={handleBookmark}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-all duration-200 font-medium shadow-sm
                ${bookmarked ? "bg-pink-500 text-white border-pink-500 shadow-pink-500/30" : "border-border bg-background hover:border-pink-300 hover:text-pink-500"}`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${heartBurst ? "heart-burst" : ""} ${bookmarked ? "fill-white" : ""}`}
              />
              <span>{bookmarked ? "Saved!" : "Bookmark"}</span>
            </button>
          </div>

          {/* ── Related questions ── */}
          {related.length > 0 && (
            <div className="mt-4 p-4 border border-border rounded-2xl bg-card shadow-sm space-y-2 dark:text-foreground animate-slide-open">
              <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-teal-500" /> Related Questions
              </h3>
              {related.map((q, i) => (
                <button
                  key={i}
                  onClick={() => onRelatedSearch?.(q)}
                  className="w-full text-left text-sm p-2 rounded-xl hover:bg-accent border border-border flex justify-between items-center cursor-pointer transition-all"
                >
                  {q}
                  <span className="text-muted-foreground">→</span>
                </button>
              ))}
            </div>
          )}

          {/* ── Flashcards (3D flip) ── */}
          {flashcards && (
            <div className="mt-4 p-4 border border-border rounded-2xl bg-card shadow-sm dark:text-foreground animate-slide-open">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <LayoutList className="w-4 h-4 text-teal-500" />
                  Flashcards ({flashIndex + 1}/{flashcards.length})
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setFlashIndex(Math.max(0, flashIndex - 1));
                      setFlipped(false);
                    }}
                    disabled={flashIndex === 0}
                    className="flex items-center gap-1 text-xs px-2 py-1 border border-border rounded-lg disabled:opacity-40 cursor-pointer hover:bg-accent transition-all"
                  >
                    <ChevronLeft className="w-3 h-3" /> Prev
                  </button>
                  <button
                    onClick={() => {
                      setFlashIndex(
                        Math.min(flashcards.length - 1, flashIndex + 1),
                      );
                      setFlipped(false);
                    }}
                    disabled={flashIndex === flashcards.length - 1}
                    className="flex items-center gap-1 text-xs px-2 py-1 border border-border rounded-lg disabled:opacity-40 cursor-pointer hover:bg-accent transition-all"
                  >
                    Next <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* 3D flip card */}
              <div
                style={{ perspective: "800px", height: 130 }}
                onClick={() => setFlipped(!flipped)}
                className="cursor-pointer w-full"
              >
                <div
                  style={{
                    position: "relative",
                    width: "100%",
                    height: "100%",
                    transformStyle: "preserve-3d",
                    transition: "transform 0.6s cubic-bezier(0.4,0,0.2,1)",
                    transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}
                >
                  {/* Front */}
                  <div
                    style={{
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      position: "absolute",
                      inset: 0,
                    }}
                    className="rounded-xl border-2 border-teal-200 dark:border-teal-800 bg-gradient-to-br from-teal-50 to-teal-100/50 dark:from-teal-950/30 dark:to-teal-900/10 flex items-center justify-center text-center p-4"
                  >
                    <p className="text-sm text-foreground/80">
                      ❓ {flashcards[flashIndex]?.q}
                    </p>
                  </div>
                  {/* Back */}
                  <div
                    style={{
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      position: "absolute",
                      inset: 0,
                      transform: "rotateY(180deg)",
                    }}
                    className="rounded-xl border-2 border-teal-400 dark:border-teal-600 bg-gradient-to-br from-teal-100 to-teal-200/50 dark:from-teal-900/50 dark:to-teal-800/20 flex items-center justify-center text-center p-4"
                  >
                    <p className="text-sm text-teal-800 dark:text-teal-300 font-medium">
                      ✅ {flashcards[flashIndex]?.a}
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                Click card to flip
              </p>
            </div>
          )}

          {/* ── Timeline (dot trail) ── */}
          {timeline && (
            <div className="mt-4 p-4 border border-border rounded-2xl bg-card shadow-sm dark:text-foreground animate-slide-open">
              <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-teal-500" /> Timeline
              </h3>
              <div className="relative pl-6">
                {/* Animated vertical line */}
                <div
                  className="absolute left-2 top-0 w-0.5 bg-gradient-to-b from-teal-400 to-teal-600/20 dark:from-teal-500 dark:to-teal-700/20 timeline-line rounded-full"
                  style={{ animationFillMode: "forwards" }}
                />
                <div className="space-y-5">
                  {timeline.map((item, i) => (
                    <div
                      key={i}
                      className="relative animate-fade-in-up"
                      style={{ animationDelay: `${i * 0.12}s`, opacity: 0 }}
                    >
                      {/* Animated dot */}
                      <div
                        className="absolute -left-4 w-3 h-3 bg-teal-500 rounded-full mt-1 shadow-sm shadow-teal-500/50 ring-2 ring-teal-200 dark:ring-teal-800"
                        style={{
                          animation: `fadeIn 0.3s ${i * 0.12}s ease forwards`,
                          opacity: 0,
                        }}
                      />
                      <p className="text-xs font-bold text-teal-600 dark:text-teal-400">
                        {item.year}
                      </p>
                      <p className="text-sm text-foreground/80">{item.event}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Quiz ── */}
          {quiz && (
            <div className="mt-4 p-4 border border-border rounded-2xl bg-card shadow-sm space-y-4 dark:text-foreground relative overflow-hidden animate-slide-open">
              <ConfettiBurst active={confetti} />
              <h3 className="font-bold text-sm flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-teal-500" /> Quiz Time!
              </h3>
              {quiz.map((q, i) => (
                <div key={i}>
                  <p className="text-sm font-medium mb-2">
                    {i + 1}. {q.q}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {q.options.map((opt, j) => {
                      let cls =
                        "text-xs p-2 border border-border rounded-xl cursor-pointer hover:bg-accent transition-all duration-200 text-left";
                      if (submitted) {
                        if (
                          opt?.trim().toLowerCase() ===
                          q.answer?.trim().toLowerCase()
                        )
                          cls +=
                            " bg-green-100 border-green-400 dark:bg-green-950/50 dark:border-green-700";
                        else if (
                          opt?.trim().toLowerCase() ===
                          userAnswers[i]?.trim().toLowerCase()
                        )
                          cls +=
                            " bg-red-100 border-red-400 dark:bg-red-950/50 dark:border-red-700";
                      } else if (userAnswers[i] === opt)
                        cls +=
                          " bg-blue-100 border-blue-400 dark:bg-blue-950/50 dark:border-blue-700";
                      return (
                        <div
                          key={j}
                          className={cls}
                          onClick={() =>
                            !submitted &&
                            setUserAnswers((p) => ({ ...p, [i]: opt }))
                          }
                        >
                          {opt}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {!submitted ? (
                <button
                  onClick={handleQuizSubmit}
                  className="text-xs px-4 py-2 bg-gradient-to-r from-teal-500 to-teal-600 text-white rounded-full hover:from-teal-600 hover:to-teal-700 cursor-pointer shadow-md shadow-teal-500/30 transition-all"
                >
                  Submit
                </button>
              ) : (
                <p className="text-sm font-bold text-teal-600 dark:text-teal-400">
                  🎉 Score: {getScore()} / {quiz.length}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground mt-6 animate-pulse">
          ⏳ Generating AI response...
        </p>
      )}
    </div>
  );
}

export default AnswerDisplay;

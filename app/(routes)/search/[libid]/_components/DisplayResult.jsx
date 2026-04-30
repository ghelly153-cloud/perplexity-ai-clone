"use client";
import React, {
  useEffect,
  useState,
  useRef,
  Suspense,
  useCallback,
} from "react";
import {
  Sparkles,
  Image,
  Video,
  List,
  Send,
  Loader2,
  Globe,
  ChevronUp,
} from "lucide-react";
import AnswerDisplay from "./AnswerDisplay";
import axios from "axios";
import { useParams, useSearchParams } from "next/navigation";
import { supabase } from "@/services/supabase";
import { Button } from "@/components/ui/button";

/* ─────────────────────────────────────────
   Constants
───────────────────────────────────────── */
const tabs = [
  { label: "Answer", icon: Sparkles },
  { label: "Images", icon: Image },
  { label: "Videos", icon: Video },
  { label: "Sources", icon: List, badge: 10 },
];

const LANGUAGES = [
  { code: "English", label: "🇺🇸 English" },
  { code: "Hindi", label: "🇮🇳 Hindi" },
  { code: "Gujarati", label: "🇮🇳 Gujarati" },
  { code: "Spanish", label: "🇪🇸 Spanish" },
  { code: "French", label: "🇫🇷 French" },
  { code: "German", label: "🇩🇪 German" },
  { code: "Arabic", label: "🇸🇦 Arabic" },
];

/* ─────────────────────────────────────────
   Reading Progress Bar
───────────────────────────────────────── */
function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0) return;
      setProgress((window.scrollY / max) * 100);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return <div className="reading-progress" style={{ width: `${progress}%` }} />;
}

/* ─────────────────────────────────────────
   FAB — Scroll to Top only (+ scrolls to input)
───────────────────────────────────────── */
function FAB() {
  const [open, setOpen] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setOpen(false);
  };

  const handleReadAloud = () => {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      setOpen(false);
      return;
    }
    const text = document.querySelector(".answer-glow")?.innerText || "";
    if (!text) return;
    const utt = new SpeechSynthesisUtterance(text);
    utt.onend = () => setSpeaking(false);
    window.speechSynthesis.speak(utt);
    setSpeaking(true);
    setOpen(false);
  };

  const [fontSize, setFontSize] = useState(14);

  /* Focus Mode — dims ALL sections, only latest (last) answer-glow stays full */
  const handleFocusMode = () => {
    setFocusMode((prev) => {
      const next = !prev;
      const glows = document.querySelectorAll(".answer-glow");
      glows.forEach((el, i) => {
        el.style.opacity = next && i < glows.length - 1 ? "0.08" : "";
        el.style.filter = next && i < glows.length - 1 ? "blur(1px)" : "";
        el.style.pointerEvents = next && i < glows.length - 1 ? "none" : "";
      });
      return next;
    });
    setOpen(false);
  };

  const handleDarkMode = () => {
    document.documentElement.classList.toggle("dark");
    setDarkMode((p) => !p);
    setOpen(false);
  };

  /* Screenshot — use DOM serialization + canvas (no external lib needed) */
  const handleScreenshot = async () => {
    setOpen(false);
    const el = document.querySelector(".answer-glow");
    if (!el) {
      alert("Answer not loaded yet.");
      return;
    }
    try {
      // Use native browser print-to-PDF alternative: open in new tab as HTML
      const html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
        <style>body{font-family:system-ui,sans-serif;padding:32px;max-width:800px;margin:auto;line-height:1.7;font-size:15px}
        strong{font-weight:600}h2,h3,h4{margin-top:1.2em}li{margin-left:1.5em;list-style:disc}</style>
        </head><body>${el.innerHTML}</body></html>`;
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "answer.html";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      console.error(e);
    }
  };

  /* Font Size cycling: 13 → 15 → 17 → 13 */
  const handleFontSize = () => {
    setFontSize((prev) => {
      const next = prev >= 17 ? 13 : prev + 2;
      document.querySelectorAll(".answer-glow").forEach((el) => {
        el.style.fontSize = next + "px";
      });
      return next;
    });
    setOpen(false);
  };

  /* Print clean answer */
  const handlePrint = () => {
    setOpen(false);
    const el = document.querySelector(".answer-glow");
    if (!el) return;
    const w = window.open("", "_blank");
    w.document.write(`<!DOCTYPE html><html><head><title>Answer</title>
      <style>body{font-family:system-ui,sans-serif;padding:40px;max-width:800px;margin:auto;line-height:1.8;font-size:15px}
      strong{font-weight:600}h2,h3{margin-top:1em}li{margin-left:1.5em;list-style:disc}
      @media print{body{padding:20px}}</style></head><body>${el.innerHTML}</body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => {
      w.print();
      w.close();
    }, 400);
  };

  /* Highlight key terms — wraps bolded words in yellow bg */
  const [highlighted, setHighlighted] = useState(false);
  const handleHighlight = () => {
    setHighlighted((prev) => {
      const next = !prev;
      document.querySelectorAll(".answer-glow strong").forEach((el) => {
        el.style.background = next ? "#fef08a" : "";
        el.style.color = next ? "#713f12" : "";
        el.style.borderRadius = next ? "3px" : "";
        el.style.padding = next ? "0 2px" : "";
      });
      return next;
    });
    setOpen(false);
  };

  /* Word Count Stats — shows a toast with reading stats */
  const [statsToast, setStatsToast] = useState(null);
  const handleStats = () => {
    setOpen(false);
    const text = document.querySelector(".answer-glow")?.innerText || "";
    if (!text) return;
    const words = text.trim().split(/\s+/).length;
    const chars = text.length;
    const sentences = (text.match(/[.!?]+/g) || []).length;
    const readMins = Math.max(1, Math.ceil(words / 200));
    setStatsToast({ words, chars, sentences, readMins });
    setTimeout(() => setStatsToast(null), 4000);
  };

  const items = [
    {
      icon: <ChevronUp className="w-4 h-4" />,
      label: "Scroll Top",
      action: scrollToTop,
    },
    {
      icon: <span className="text-sm">{speaking ? "⏹" : "🔊"}</span>,
      label: speaking ? "Stop" : "Read Aloud",
      action: handleReadAloud,
    },
    {
      icon: <span className="text-sm">{focusMode ? "👁" : "🎯"}</span>,
      label: focusMode ? "Exit Focus" : "Focus",
      action: handleFocusMode,
    },
    {
      icon: <span className="text-sm">{darkMode ? "☀️" : "🌙"}</span>,
      label: darkMode ? "Light" : "Dark Mode",
      action: handleDarkMode,
    },
    {
      icon: <span className="text-sm">💾</span>,
      label: "Save HTML",
      action: handleScreenshot,
    },
    {
      icon: <span className="text-sm">📊</span>,
      label: "Stats",
      action: handleStats,
    },
    {
      icon: <span className="text-sm">🔡</span>,
      label: `Font ${fontSize}px`,
      action: handleFontSize,
    },
    {
      icon: <span className="text-sm">{highlighted ? "🚫" : "✏️"}</span>,
      label: highlighted ? "Clear HL" : "Highlight",
      action: handleHighlight,
    },
  ];

  return (
    <div className="fixed bottom-28 right-4 z-50 flex flex-col items-end gap-2">
      {/* Stats toast */}
      {statsToast && (
        <div className="fixed top-4 right-4 z-[999] bg-card border border-border rounded-2xl shadow-xl p-4 animate-fade-in-up text-sm space-y-1 min-w-[180px]">
          <p className="font-bold text-teal-600 mb-2">📊 Answer Stats</p>
          <p>
            📝 <span className="font-medium">{statsToast.words}</span> words
          </p>
          <p>
            🔤 <span className="font-medium">{statsToast.chars}</span>{" "}
            characters
          </p>
          <p>
            💬 <span className="font-medium">{statsToast.sentences}</span>{" "}
            sentences
          </p>
          <p>
            ⏱ <span className="font-medium">{statsToast.readMins}</span> min
            read
          </p>
        </div>
      )}
      <div
        className={`fab-menu flex flex-col items-end gap-2 ${open ? "fab-open" : ""}`}
      >
        {items.map((item, i) => (
          <div key={i} className="fab-item flex items-center gap-2">
            <span className="text-xs bg-card border border-border rounded-full px-2.5 py-1 shadow-sm font-medium whitespace-nowrap">
              {item.label}
            </span>
            <button
              onClick={item.action}
              className="w-9 h-9 flex items-center justify-center rounded-full bg-card border border-border shadow-md hover:border-teal-300 hover:text-teal-600 transition-all"
            >
              {item.icon}
            </button>
          </div>
        ))}
      </div>
      <button
        onClick={() => setOpen(!open)}
        className={`w-12 h-12 rounded-full flex items-center justify-center shadow-xl transition-all duration-300
          bg-gradient-to-br from-teal-500 to-teal-600 text-white hover:scale-110 active:scale-95
          ${open ? "rotate-45" : "rotate-0"}`}
        style={{ boxShadow: "0 4px 20px rgba(20,184,166,0.4)" }}
      >
        <span className="text-xl leading-none">+</span>
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────
   Animated typing indicator
───────────────────────────────────────── */
function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 mt-6 px-5 py-4 rounded-2xl bg-card border border-border/50 w-fit shadow-sm">
      <span className="text-xs text-muted-foreground">AI is thinking</span>
      <span
        className="typing-dot"
        style={{ background: "var(--teal,#1a7a6e)" }}
      />
      <span
        className="typing-dot"
        style={{ background: "var(--teal,#1a7a6e)" }}
      />
      <span
        className="typing-dot"
        style={{ background: "var(--teal,#1a7a6e)" }}
      />
    </div>
  );
}

/* ─────────────────────────────────────────
   Scroll-reveal wrapper
───────────────────────────────────────── */
function RevealWrapper({ children, delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(30px)",
        transition: `opacity 0.5s ${delay}s ease, transform 0.5s ${delay}s ease`,
      }}
    >
      {children}
    </div>
  );
}

/* ─────────────────────────────────────────
   Tab underline with smooth morph slide
───────────────────────────────────────── */
function TabBar({ tabs, activeTab, setActiveTab }) {
  const tabRefs = useRef([]);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const idx = tabs.findIndex((t) => t.label === activeTab);
    const el = tabRefs.current[idx];
    if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
  }, [activeTab, tabs]);

  return (
    <div className="relative flex items-center space-x-6 border-b border-border/50 pb-2 mt-6">
      {tabs.map(({ label, icon: Icon, badge }, i) => (
        <button
          key={label}
          ref={(el) => (tabRefs.current[i] = el)}
          onClick={() => setActiveTab(label)}
          className={`flex items-center gap-1.5 relative text-sm font-medium transition-colors duration-200 pb-1
            ${activeTab === label ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Icon className="w-4 h-4" />
          <span>{label}</span>
          {badge && (
            <span className="ml-1 text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">
              {badge}
            </span>
          )}
        </button>
      ))}

      {/* Morphing underline */}
      <div
        className="absolute bottom-0 h-0.5 bg-gradient-to-r from-teal-500 to-teal-600 rounded-full"
        style={{
          left: indicator.left,
          width: indicator.width,
          transition:
            "left 0.3s cubic-bezier(0.4,0,0.2,1), width 0.3s cubic-bezier(0.4,0,0.2,1)",
        }}
      />
    </div>
  );
}

/* ─────────────────────────────────────────
   Sticky mini-header
───────────────────────────────────────── */
function StickyMiniHeader({ title, activeTab, setActiveTab }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 120);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/50
        transition-all duration-300 ${visible ? "translate-y-0 opacity-100 shadow-sm" : "-translate-y-full opacity-0"}`}
    >
      <div className="max-w-3xl mx-auto px-4 py-2 flex items-center gap-4">
        <p className="text-sm font-semibold text-foreground truncate flex-1">
          {title}
        </p>
        <div className="flex items-center gap-3">
          {tabs.map(({ label, icon: Icon }) => (
            <button
              key={label}
              onClick={() => setActiveTab(label)}
              className={`flex items-center gap-1 text-xs font-medium transition-colors
                ${activeTab === label ? "text-teal-600 dark:text-teal-400" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   Source card with flip animation
───────────────────────────────────────── */
function SourceCard({ item, index }) {
  const [showTooltip, setShowTooltip] = useState(false);
  let hostname = "";
  try {
    hostname = new URL(item.url).hostname;
  } catch {}

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="source-flip block"
      style={{ height: 110 }}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div className="source-flip-inner rounded-xl border border-border bg-card hover:border-teal-300/50 hover:shadow-md transition-shadow">
        {/* Front */}
        <div className="source-flip-front w-full h-full rounded-xl p-4">
          <div className="flex gap-3 items-start">
            <span className="text-sm font-bold text-muted-foreground">
              {index + 1}
            </span>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <img
                  src={`https://www.google.com/s2/favicons?domain=${item.url}&sz=32`}
                  width={14}
                  height={14}
                  alt=""
                />
                <span className="text-xs text-muted-foreground">
                  {hostname}
                </span>
              </div>
              <h3 className="font-semibold text-sm text-foreground line-clamp-2">
                {item.title}
              </h3>
            </div>
          </div>
        </div>
        {/* Back */}
        <div className="source-flip-back w-full h-full rounded-xl p-4 bg-gradient-to-br from-teal-50 to-teal-100/50 dark:from-teal-950/30 dark:to-teal-900/10 flex flex-col justify-center">
          <p className="text-xs text-foreground/80 line-clamp-3">
            {item.description}
          </p>
          <p className="text-[10px] text-teal-600 dark:text-teal-400 mt-2 truncate">
            {item.url}
          </p>
        </div>
      </div>
    </a>
  );
}

function SkeletonBlock() {
  return (
    <div className="mt-10 pb-10 border-b border-border/50 animate-pulse">
      <div className="h-8 w-2/3 skeleton rounded-xl mb-6" />
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-24 skeleton rounded-xl" />
        ))}
      </div>
      <div className="space-y-3">
        <div className="h-4 skeleton rounded w-full" />
        <div className="h-4 skeleton rounded w-5/6" />
        <div className="h-4 skeleton rounded w-4/6" />
        <div className="h-4 skeleton rounded w-full" />
        <div className="h-4 skeleton rounded w-3/4" />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   ChatBlock
───────────────────────────────────────── */
function ChatBlock({ chat, language }) {
  const [activeTab, setActiveTab] = useState("Answer");
  const [visibleSources, setVisibleSources] = useState(5);

  const videos =
    chat.searchResult?.slice(0, 4).map((item) => ({
      ...item,
      youtubeSearch: `https://www.youtube.com/results?search_query=${encodeURIComponent(item.title)}`,
    })) || [];

  return (
    <RevealWrapper>
      <div className="mt-10 border-b border-border/50 pb-10">
        <StickyMiniHeader
          title={chat.userSearchInput}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

        <h2 className="font-bold text-2xl md:text-3xl text-foreground line-clamp-2 mb-1">
          {chat.userSearchInput}
        </h2>

        {/* Tab bar with morphing underline */}
        <TabBar tabs={tabs} activeTab={activeTab} setActiveTab={setActiveTab} />

        <div>
          {activeTab === "Answer" && (
            <>
              <AnswerDisplay
                searchResult={{ results: chat.searchResult }}
                aiResponse={chat.aiResp}
                onRelatedSearch={(query) =>
                  window.dispatchEvent(
                    new CustomEvent("relatedSearch", { detail: query }),
                  )
                }
                language={language}
              />
              {!chat.aiResp && <TypingIndicator />}
            </>
          )}

          {activeTab === "Images" && (
            <div className="grid grid-cols-3 gap-3 mt-4">
              {chat.searchResult
                ?.filter((i) => i.thumbnail)
                ?.slice(0, 6)
                .map((item, i) => (
                  <RevealWrapper key={i} delay={i * 0.05}>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group overflow-hidden rounded-xl border border-border hover:border-teal-300/50 hover:shadow-md transition-all duration-200"
                    >
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-full h-32 object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <p className="text-xs text-muted-foreground mt-1 truncate px-1 pb-1">
                        {item.title}
                      </p>
                    </a>
                  </RevealWrapper>
                ))}
            </div>
          )}

          {activeTab === "Videos" && (
            <div className="grid grid-cols-2 gap-4 mt-4">
              {videos.map((item, i) => (
                <RevealWrapper key={i} delay={i * 0.08}>
                  <a
                    href={item.youtubeSearch}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border border-border rounded-xl overflow-hidden hover:border-teal-300/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <div className="bg-muted flex items-center justify-center h-40">
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/b/b8/YouTube_Logo_2017.svg"
                        className="w-24 opacity-30"
                        alt="YouTube"
                      />
                    </div>
                    <div className="p-3">
                      <h3 className="font-medium text-sm line-clamp-2 text-foreground">
                        {item.title}
                      </h3>
                      <p className="text-xs text-red-500 mt-1">
                        ▶ Search on YouTube
                      </p>
                    </div>
                  </a>
                </RevealWrapper>
              ))}
            </div>
          )}

          {activeTab === "Sources" && (
            <div className="flex flex-col gap-3 mt-4 mb-40">
              {chat.searchResult?.slice(0, visibleSources).map((item, i) => (
                <RevealWrapper key={i} delay={i * 0.05}>
                  <SourceCard item={item} index={i} />
                </RevealWrapper>
              ))}
              {chat.searchResult?.length > visibleSources && (
                <button
                  onClick={() => setVisibleSources((p) => p + 5)}
                  className="text-sm text-teal-600 dark:text-teal-400 border border-teal-300 dark:border-teal-700 rounded-xl py-2 hover:bg-teal-50 dark:hover:bg-teal-950/50 transition-all cursor-pointer"
                >
                  Load More ↓
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </RevealWrapper>
  );
}

/* ─────────────────────────────────────────
   DisplayResultInner (main logic)
───────────────────────────────────────── */
function DisplayResultInner({ searchInputRecord }) {
  const [chats, setChats] = useState([]);
  const [userInput, setUserInput] = useState("");
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [language, setLanguage] = useState("English");
  const [inputFocused, setInputFocused] = useState(false);
  const followupsDoneRef = useRef(false);
  const { libid } = useParams();
  const searchParams = useSearchParams();

  const model = searchParams.get("model") || "llama-3.3-70b-versatile";
  const mood = searchParams.get("mood") || "";
  const webOption = searchParams.get("web") || "on";

  // ✅ SSR-safe sessionStorage read
  const getFileData = () => {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(sessionStorage.getItem("attachedFile") || "{}");
    } catch {
      return {};
    }
  };

  useEffect(() => {
    if (!searchInputRecord) return;
    LoadOrFetch();
  }, [searchInputRecord]);

  useEffect(() => {
    const handler = (e) => SearchAndSave(e.detail);
    window.addEventListener("relatedSearch", handler);
    return () => window.removeEventListener("relatedSearch", handler);
  }, [libid, language]);

  const handleSend = async () => {
    if (!userInput?.trim()) return;
    const query = userInput.trim();
    setUserInput("");
    setLoadingSearch(true);
    await SearchAndSave(query);
    setLoadingSearch(false);
  };

  const runFollowups = async (firstSearchInput) => {
    if (followupsDoneRef.current) return;
    if (webOption === "off") return;
    followupsDoneRef.current = true;
    try {
      const { data: suggestions } = await axios.post("/api/suggest-followups", {
        searchInput: firstSearchInput,
        model,
      });
      if (!Array.isArray(suggestions) || suggestions.length === 0) return;
      for (const query of suggestions) {
        await new Promise((r) => setTimeout(r, 10000));
        await SearchAndSave(query);
      }
    } catch (err) {
      console.log("Followup error:", err);
    }
  };

  const pollForAiResp = (
    recordId,
    isFollowupTrigger = false,
    firstSearchInput = "",
  ) => {
    let attempts = 0;
    const interval = setInterval(async () => {
      attempts++;
      const { data } = await supabase
        .from("Chats")
        .select("*")
        .eq("id", recordId)
        .single();
      if (data?.aiResp) {
        setChats((prev) => prev.map((c) => (c.id === recordId ? data : c)));
        clearInterval(interval);
        if (isFollowupTrigger) runFollowups(firstSearchInput);
      }
      if (attempts >= 25) clearInterval(interval);
    }, 2000);
  };

  const SearchAndSave = async (query) => {
    try {
      const result = await axios.post("/api/tavily-search-api", {
        searchInput: query,
        searchType: "basic",
      });
      const formattedResult = result.data?.results?.map((item) => ({
        title: item?.title,
        description: item?.content,
        url: item?.url,
        thumbnail:
          item?.thumbnail ||
          `https://www.google.com/s2/favicons?domain=${item?.url}&sz=64`,
      }));
      const { data } = await supabase
        .from("Chats")
        .insert([
          {
            libid,
            searchResult: formattedResult,
            userSearchInput: query,
            isFollowup: true,
          },
        ])
        .select();
      const newChat = data?.[0];
      setChats((prev) => [...prev, newChat]);
      const mood = searchParams.get("mood") || "";
      await new Promise((r) => setTimeout(r, 2000));
      await axios.post("/api/llm-model", {
        searchInput: query,
        searchResult: formattedResult,
        recordId: newChat?.id,
        language,
        mood,
        // ✅ No file data for followups — files only on first search
      });
      pollForAiResp(newChat?.id);
    } catch (err) {
      console.log("SearchAndSave error:", err);
    }
  };

  const LoadOrFetch = async () => {
    const { data } = await supabase
      .from("Chats")
      .select("*")
      .eq("libid", libid);

    if (data?.length > 0) {
      // ✅ Only load FIRST chat (the real one), ignore followups
      setChats(data);
      followupsDoneRef.current = true;
      data.forEach((chat) => {
        if (!chat.aiResp) pollForAiResp(chat.id);
      });
    } else {
      try {
        const fileBase64 = sessionStorage.getItem("fileBase64") || "";
        const fileMimeType = sessionStorage.getItem("fileMimeType") || "";
        const fileContext = sessionStorage.getItem("fileContext") || "";
        sessionStorage.removeItem("fileBase64");
        sessionStorage.removeItem("fileMimeType");
        sessionStorage.removeItem("fileContext");

        const hasFile = !!(fileBase64 || fileContext);
        // ✅ Set IMMEDIATELY before any await
        if (hasFile) followupsDoneRef.current = true;

        const result = await axios.post("/api/tavily-search-api", {
          searchInput: searchInputRecord?.searchInput,
          searchType: searchInputRecord?.type,
          webOption,
        });
        const formattedResult = result.data?.results?.map((item) => ({
          title: item?.title,
          description: item?.content,
          url: item?.url,
          thumbnail:
            item?.thumbnail ||
            `https://www.google.com/s2/favicons?domain=${item?.url}&sz=64`,
        }));
        const { data: inserted } = await supabase
          .from("Chats")
          .insert([
            {
              libid,
              searchResult: formattedResult,
              userSearchInput: searchInputRecord?.searchInput,
            },
          ])
          .select();
        const newChat = inserted?.[0];
        setChats([newChat]);
        await axios.post("/api/llm-model", {
          searchInput: searchInputRecord?.searchInput,
          searchResult: formattedResult,
          recordId: newChat?.id,
          language,
          mood,
          model,
          fileBase64,
          fileMimeType,
          fileContext,
        });
        // ✅ Never trigger followups for file searches
        const shouldFollowup = !hasFile && webOption !== "off";
        pollForAiResp(
          newChat?.id,
          shouldFollowup,
          shouldFollowup ? searchInputRecord?.searchInput : "",
        );
      } catch (err) {
        console.log("ERROR:", err);
      }
    }
  };

  return (
    <div className="pb-28 relative min-h-screen">
      {/* Animated mesh gradient background */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 80% 60% at 20% 10%, rgba(20,184,166,0.12) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 80% 80%, rgba(99,102,241,0.1) 0%, transparent 55%), radial-gradient(ellipse 50% 40% at 60% 30%, rgba(245,158,11,0.07) 0%, transparent 50%)",
            animation: "meshMove 12s ease-in-out infinite alternate",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 70% 50% at 90% 20%, rgba(236,72,153,0.07) 0%, transparent 55%), radial-gradient(ellipse 60% 60% at 10% 80%, rgba(20,184,166,0.08) 0%, transparent 55%)",
            animation: "meshMove2 15s ease-in-out infinite alternate",
          }}
        />
        <style>{`
          @keyframes meshMove {
            0%   { transform: translate(0,0) scale(1); }
            100% { transform: translate(30px,20px) scale(1.05); }
          }
          @keyframes meshMove2 {
            0%   { transform: translate(0,0) scale(1.02); }
            100% { transform: translate(-25px,15px) scale(1); }
          }
        `}</style>
      </div>
      {/* Global reading progress bar */}
      <ReadingProgressBar />

      {/* FAB speed-dial */}
      <FAB />
      {chats.length === 0 && <SkeletonBlock />}
      {chats.map((chat) => (
        <ChatBlock key={chat.id} chat={chat} language={language} />
      ))}

      {/* ── Bottom input bar ── */}
      <div
        className={`bg-background/80 backdrop-blur-md w-full border rounded-2xl shadow-2xl shadow-black/10 p-3 px-4 flex flex-col gap-2 fixed bottom-6 max-w-md lg:max-w-xl xl:max-w-3xl transition-all duration-300
          ${
            inputFocused
              ? "border-teal-400/60 shadow-teal-500/10 input-glow"
              : "border-border/50"
          }`}
      >
        {/* Language flag pills */}
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <div className="flex gap-1 flex-wrap">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => setLanguage(lang.code)}
                className={`text-xs px-2.5 py-1 rounded-full border transition-all duration-200 font-medium
                  ${
                    language === lang.code
                      ? "bg-gradient-to-r from-teal-500 to-teal-600 text-white border-transparent shadow-sm scale-105"
                      : "text-muted-foreground border-border hover:border-teal-300 bg-background/60 hover:scale-105"
                  }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {/* Follow-up input */}
        <div className="flex justify-between items-center gap-2 border-t border-border/30 pt-2">
          <input
            placeholder="Ask a follow-up question..."
            className="outline-none w-full text-sm bg-transparent text-foreground placeholder:text-muted-foreground"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
          />
          {userInput?.length > 0 && (
            <Button
              onClick={handleSend}
              disabled={loadingSearch}
              size="sm"
              className="rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 text-white h-8 px-3 shadow-lg shadow-teal-500/30"
            >
              {loadingSearch ? (
                <Loader2 className="animate-spin h-3.5 w-3.5" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   Exported component
───────────────────────────────────────── */
function DisplayResult({ searchInputRecord }) {
  return (
    <Suspense fallback={null}>
      <DisplayResultInner searchInputRecord={searchInputRecord} />
    </Suspense>
  );
}

export default DisplayResult;

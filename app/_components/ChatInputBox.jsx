"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUser } from "@clerk/nextjs";
import {
  Atom,
  AudioLines,
  Cpu,
  Paperclip,
  SearchCheck,
  Globe,
  Mic,
  ArrowRight,
  Sparkles,
  TrendingUp,
  X,
  Clock,
  Keyboard,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AIModelsOption, WebOptions, AttachOptions } from "@/services/Shared";
import { supabase } from "@/services/supabase";
import { v4 as uuidv4 } from "uuid";
import { useRouter } from "next/navigation";

/* ── Constants ── */
const PLACEHOLDERS = [
  "Ask anything...",
  "What is quantum computing?",
  "Latest news on AI...",
  "How does the brain work?",
  "Best places to visit in India...",
  "Explain black holes simply...",
];
const TRENDING = [
  { label: "AI in 2025", badge: "🔥" },
  { label: "Climate Change", badge: "🌍" },
  { label: "SpaceX Mission", badge: "🚀" },
  { label: "ChatGPT vs Gemini", badge: "⚡" },
  { label: "India Economy", badge: "📈" },
  { label: "Bitcoin Price", badge: "💰" },
];
const MOODS = [
  {
    emoji: "🤔",
    label: "Curious",
    tone: "in an educational, in-depth and fascinating way",
    color: "from-blue-500 to-blue-600",
  },
  {
    emoji: "😰",
    label: "Stressed",
    tone: "in a calm, simple and reassuring way",
    color: "from-green-500 to-green-600",
  },
  {
    emoji: "😴",
    label: "Bored",
    tone: "in a fun, entertaining and engaging way",
    color: "from-orange-500 to-orange-600",
  },
  {
    emoji: "🎓",
    label: "Study",
    tone: "in a structured, academic and detailed way",
    color: "from-purple-500 to-purple-600",
  },
];
const SEARCH_TYPES = [
  { value: "search", label: "🔍 General" },
  { value: "news", label: "📰 News" },
  { value: "academic", label: "🎓 Academic" },
  { value: "research", label: "🧪 Research" },
];
const ORBS = [
  {
    w: 400,
    h: 400,
    top: "25%",
    left: "25%",
    color: "#14b8a6",
    op: 0.28,
    dur: "8s",
    delay: "0s",
  },
  {
    w: 350,
    h: 350,
    bottom: "25%",
    right: "25%",
    color: "#a855f7",
    op: 0.25,
    dur: "10s",
    delay: "1.5s",
  },
  {
    w: 500,
    h: 500,
    top: "50%",
    left: "50%",
    color: "#3b82f6",
    op: 0.2,
    dur: "12s",
    delay: "3s",
    extra: { transform: "translate(-50%,-50%)" },
  },
  {
    w: 280,
    h: 280,
    top: "0%",
    right: "33%",
    color: "#ec4899",
    op: 0.22,
    dur: "9s",
    delay: "2s",
  },
  {
    w: 260,
    h: 260,
    bottom: "0%",
    left: "33%",
    color: "#f59e0b",
    op: 0.2,
    dur: "11s",
    delay: "4s",
  },
  {
    w: 240,
    h: 240,
    bottom: "25%",
    right: "10%",
    color: "#06b6d4",
    op: 0.22,
    dur: "7s",
    delay: "1s",
  },
];
const MODEL_COLORS = {
  "llama-3.1-8b-instant": "#f59e0b",
  "llama-3.3-70b-versatile": "#14b8a6",
  "mixtral-8x7b-32768": "#a855f7",
};

/* ── Particle Canvas ── */
function ParticleField() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = Array.from({ length: 50 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.5,
      dx: (Math.random() - 0.5) * 0.3,
      dy: (Math.random() - 0.5) * 0.3,
      op: Math.random() * 0.4 + 0.1,
    }));
    let animId;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(20,184,166,${p.op})`;
        ctx.fill();
        p.x += p.dx;
        p.y += p.dy;
        if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
      });
      animId = requestAnimationFrame(draw);
    };
    draw();
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);
  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        opacity: 0.6,
      }}
    />
  );
}

/* ── Greeting by time ── */
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

/* ── Logo with orbit dots ── */
function AnimatedLogo() {
  const [explode, setExplode] = useState(false);
  return (
    <div
      className="animate-[fadeInUp_0.6s_ease_forwards] mb-0"
      onMouseEnter={() => {
        setExplode(true);
        setTimeout(() => setExplode(false), 600);
      }}
    >
      <div
        className="relative group cursor-pointer"
        style={{ width: 160, height: 100 }}
      >
        {/* Orbit ring */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: 70,
            height: 70,
            marginTop: -35,
            marginLeft: -35,
            borderRadius: "50%",
            border: "1px dashed rgba(20,184,166,0.3)",
            animation: "spinRing 12s linear infinite",
          }}
        />
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="orbit-dot"
            style={
              explode
                ? {
                    top: "50%",
                    left: "50%",
                    "--tx": `${(i - 1) * 60}px`,
                    "--ty": `${i === 1 ? -60 : 40}px`,
                    animationName: "explode",
                    animationDuration: "0.5s",
                    animationTimingFunction: "ease",
                    animationFillMode: "forwards",
                    animationDelay: `${i * 0.05}s`,
                  }
                : {
                    animationDelay: `${-i}s`,
                  }
            }
          />
        ))}
        <div className="absolute -inset-4 bg-teal-400/10 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        <Image
          src="/logo.png"
          alt="logo"
          width={160}
          height={80}
          className="relative drop-shadow-2xl transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    </div>
  );
}

/* ── Search history dropdown item ── */
function HistoryItem({ item, onSelect }) {
  return (
    <button
      onClick={() => onSelect(item.searchInput)}
      className="w-full text-left px-3 py-2 text-xs hover:bg-teal-50 dark:hover:bg-teal-950/40 flex items-center gap-2 transition-colors rounded-lg"
    >
      <Clock className="w-3 h-3 text-muted-foreground flex-shrink-0" />
      <span className="truncate text-foreground/80">{item.searchInput}</span>
    </button>
  );
}

/* ── Main component ── */
function ChatInputBox() {
  const [userSearchInput, setUserSearchInput] = useState("");
  const [searchType, setSearchType] = useState("search");
  const [selectedModel, setSelectedModel] = useState(AIModelsOption[0]);
  const [selectedWebOption, setSelectedWebOption] = useState(WebOptions[0]);
  const [attachedFile, setAttachedFile] = useState(null);
  const [fileBase64, setFileBase64] = useState("");
  const [fileMimeType, setFileMimeType] = useState("");
  const [fileContext, setFileContext] = useState("");
  const [filePreview, setFilePreview] = useState(null); // image preview URL
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceWave, setVoiceWave] = useState([]);
  const [selectedMood, setSelectedMood] = useState(null);
  const [moodPulse, setMoodPulse] = useState(null);
  const [showDebate, setShowDebate] = useState(false);
  const [debateTopic, setDebateTopic] = useState("");
  const [debateResult, setDebateResult] = useState(null);
  const [debateLoading, setDebateLoading] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [focused, setFocused] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [recentSearches, setRecentSearches] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [todayCount, setTodayCount] = useState(0);
  const [sendRipple, setSendRipple] = useState(false);
  const [fileBadgePulse, setFileBadgePulse] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [charCount, setCharCount] = useState(0);
  const router = useRouter();
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const fileBase64Ref = useRef("");
  const fileMimeTypeRef = useRef("");
  const fileContextRef = useRef("");

  useEffect(() => {
    setMounted(true);
    const interval = setInterval(
      () => setPlaceholderIdx((p) => (p + 1) % PLACEHOLDERS.length),
      3000,
    );
    return () => clearInterval(interval);
  }, []);

  // Load recent searches + today count from Supabase
  useEffect(() => {
    if (!user) return;
    const email = user.primaryEmailAddress?.emailAddress;
    supabase
      .from("Library")
      .select("searchInput,created_at")
      .eq("userEmail", email)
      .order("id", { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (!data) return;
        setRecentSearches(data);
        const today = data.filter((d) => {
          const t = new Date(d.created_at);
          const now = new Date();
          return t.toDateString() === now.toDateString();
        });
        setTodayCount(today.length);
      });
  }, [user]);

  // Mouse parallax
  useEffect(() => {
    const onMove = (e) =>
      setMousePos({
        x: e.clientX / window.innerWidth - 0.5,
        y: e.clientY / window.innerHeight - 0.5,
      });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setShowHistory(false);
        setShowShortcuts(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Voice waveform animation
  useEffect(() => {
    if (!listening) {
      setVoiceWave([]);
      return;
    }
    const iv = setInterval(() => {
      setVoiceWave(Array.from({ length: 8 }, () => Math.random() * 20 + 4));
    }, 80);
    return () => clearInterval(iv);
  }, [listening]);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachedFile(file);
    setFileMimeType(file.type);
    fileMimeTypeRef.current = file.type;
    setFileBadgePulse(true);
    setTimeout(() => setFileBadgePulse(false), 600);
    const reader = new FileReader();
    if (file.type.startsWith("image/") || file.type === "application/pdf") {
      reader.onload = () => {
        const b64 = reader.result.split(",")[1];
        setFileBase64(b64);
        fileBase64Ref.current = b64;
        setFileContext("");
        fileContextRef.current = "";
        if (file.type.startsWith("image/")) setFilePreview(reader.result);
      };
      reader.readAsDataURL(file);
    } else {
      reader.onload = () => {
        setFileContext(reader.result);
        fileContextRef.current = reader.result;
        setFileBase64("");
        fileBase64Ref.current = "";
        setFilePreview(null);
      };
      reader.readAsText(file);
    }
    e.target.value = "";
  };

  const clearFile = () => {
    setAttachedFile(null);
    setFileBase64("");
    fileBase64Ref.current = "";
    setFileContext("");
    fileContextRef.current = "";
    setFileMimeType("");
    fileMimeTypeRef.current = "";
    setFilePreview(null);
  };

  const onSearchQuery = async (query) => {
    const q = query || userSearchInput;
    if (!q) return;
    setSendRipple(true);
    setTimeout(() => setSendRipple(false), 600);
    setLoading(true);
    const libid = uuidv4();
    await supabase
      .from("Library")
      .insert([
        {
          searchInput: q,
          userEmail: user?.primaryEmailAddress?.emailAddress,
          type: searchType,
          libid,
          model: selectedModel.modelApi,
          webOption: selectedWebOption.value,
        },
      ])
      .select();
    setLoading(false);
    const b64 = fileBase64Ref.current;
    const mime = fileMimeTypeRef.current;
    const ctx = fileContextRef.current;
    if (b64 || ctx) {
      sessionStorage.setItem("fileBase64", b64);
      sessionStorage.setItem("fileMimeType", mime);
      sessionStorage.setItem("fileContext", ctx);
    } else {
      sessionStorage.removeItem("fileBase64");
      sessionStorage.removeItem("fileMimeType");
      sessionStorage.removeItem("fileContext");
    }
    router.push(
      `/search/${libid}?mood=${encodeURIComponent(selectedMood?.tone || "")}&model=${encodeURIComponent(selectedModel.modelApi || "")}&web=${encodeURIComponent(selectedWebOption.value || "")}`,
    );
  };

  const handleVoiceSearch = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return alert("Voice search not supported.");
    const r = new SR();
    r.lang = "en-US";
    r.start();
    setListening(true);
    r.onresult = (e) => {
      setUserSearchInput(e.results[0][0].transcript);
      setListening(false);
    };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
  };

  const handlePaste = (e) => {
    const text = e.clipboardData?.getData("text");
    if (text?.length > 100)
      setTimeout(() => onSearchQuery(text.slice(0, 300)), 100);
  };

  const handleDebate = async () => {
    if (!debateTopic.trim()) return;
    setDebateLoading(true);
    try {
      const res = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_GROQ_API_KEY}`,
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            messages: [
              {
                role: "user",
                content: `For "${debateTopic}", generate debate with 10 points each. Return ONLY JSON:\n{"pro":{"title":"Pro Side","points":["p1","p2","p3","p4","p5","p6","p7","p8","p9","p10"]},"con":{"title":"Con Side","points":["p1","p2","p3","p4","p5","p6","p7","p8","p9","p10"]}}`,
              },
            ],
            max_tokens: 1000,
          }),
        },
      );
      const data = await res.json();
      setDebateResult(
        JSON.parse(
          data?.choices?.[0]?.message?.content
            ?.replace(/```json|```/g, "")
            .trim(),
        ),
      );
    } catch (e) {
      console.log(e);
    }
    setDebateLoading(false);
  };

  const modelColor = MODEL_COLORS[selectedModel?.modelApi] || "#14b8a6";

  if (!mounted) return null;

  return (
    <div
      className="relative flex flex-col min-h-screen items-center justify-start pt-8 w-full px-4 overflow-hidden pb-8"
      onClickCapture={() => setShowHistory(false)}
    >
      {/* ── F1: Animated background with mouse parallax ── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: -1,
          overflow: "hidden",
        }}
      >
        {/* F3: Depth gradient */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 80% 50% at 50% 0%, rgba(20,184,166,0.18) 0%, transparent 60%), linear-gradient(135deg, rgba(20,184,166,0.12) 0%, transparent 50%, rgba(168,85,247,0.10) 100%)",
          }}
        />
        {/* F2: Mouse-parallax orbs */}
        {ORBS.map((o, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              width: o.w,
              height: o.h,
              top: o.top,
              left: o.left,
              right: o.right,
              bottom: o.bottom,
              borderRadius: "50%",
              opacity: o.op,
              background: `radial-gradient(circle, ${o.color} 0%, transparent 70%)`,
              filter: "blur(60px)",
              animation: `float ${o.dur} ease-in-out infinite ${o.delay}`,
              transform: `translate(${mousePos.x * (i + 1) * 12}px, ${mousePos.y * (i + 1) * 8}px)`,
              transition: "transform 0.3s ease",
              ...(o.extra || {}),
            }}
          />
        ))}
        {/* F4: Grid overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.015,
            backgroundImage:
              "linear-gradient(rgba(0,0,0,1) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,1) 1px,transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
        {/* F5: Noise texture */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.025,
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")",
            backgroundSize: "128px 128px",
          }}
        />
      </div>

      {/* F1: Particle field */}
      <ParticleField />

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept="image/*,.pdf,.docx,.txt,.js,.py,.csv,.ts,.jsx,.tsx,.json,.md"
        onChange={handleFileSelect}
      />

      {/* ── F7: Logo with orbit + greeting ── */}
      <AnimatedLogo />

      {/* F10: Greeting by time of day */}
      <p className="text-muted-foreground text-sm mb-1 animate-[fadeIn_0.6s_ease_0.15s_forwards] opacity-0 font-medium">
        {getGreeting()}
        {user?.firstName ? `, ${user.firstName}` : ""} 👋
      </p>

      <p className="text-muted-foreground text-sm 2 animate-[fadeIn_0.6s_ease_0.2s_forwards] opacity-0 flex items-center gap-2">
        <Sparkles className="h-3.5 w-3.5 text-teal-500" />
        Your AI-powered search companion
        <Sparkles className="h-3.5 w-3.5 text-purple-500" />
      </p>

      {/* F11: Today's search count badge */}
      {todayCount > 0 && (
        <div className="mb-3 text-[10px] px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-600 dark:text-teal-400 animate-badge-pop">
          🔍 {todayCount} searches today
        </div>
      )}

      {/* Mode toggle */}
      <div className="flex gap-2 mb-3 p-1 bg-muted/50 dark:bg-muted/20 rounded-full border border-border/50 animate-[fadeIn_0.6s_ease_0.3s_forwards] opacity-0 backdrop-blur-sm">
        {[
          { icon: "🔍", label: "Search", val: false },
          { icon: "⚔️", label: "AI Debate", val: true },
        ].map(({ icon, label, val }) => (
          <button
            key={label}
            onClick={() => setShowDebate(val)}
            className={`flex items-center gap-1.5 text-sm px-5 py-2 rounded-full transition-all duration-300 font-medium ${showDebate === val ? "bg-gradient-to-r from-teal-500 to-teal-600 text-white shadow-lg shadow-teal-500/30 scale-[1.02]" : "text-muted-foreground hover:text-foreground"}`}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {!showDebate ? (
        <div className="w-full max-w-2xl animate-[fadeInUp_0.6s_ease_0.4s_forwards] opacity-0">
          {/* Search type chips */}
          <div className="flex gap-2 mb-4 flex-wrap justify-center">
            {SEARCH_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => setSearchType(t.value)}
                className={`text-xs px-4 py-1.5 rounded-full border transition-all duration-200 font-medium ${searchType === t.value ? "bg-foreground text-background border-foreground shadow-sm scale-105" : "text-muted-foreground border-border hover:border-foreground/30 bg-background/60 backdrop-blur-sm hover:scale-105"}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* F12: Active selections bar with model color */}
          <div className="flex gap-2 mb-2 flex-wrap px-1 items-center">
            <span
              className="text-[10px] px-2 py-0.5 rounded-full border font-medium transition-all"
              style={{
                background: `${modelColor}18`,
                borderColor: `${modelColor}40`,
                color: modelColor,
              }}
            >
              🤖 {selectedModel.name}
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${selectedWebOption.value === "off" ? "bg-red-50 border-red-200 text-red-600 dark:bg-red-950/40 dark:border-red-800 dark:text-red-400" : selectedWebOption.value === "academic" ? "bg-purple-50 border-purple-200 text-purple-600 dark:bg-purple-950/40" : "bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-950/40"}`}
            >
              🌐 Web: {selectedWebOption.name}
            </span>
            {attachedFile && (
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 font-medium flex items-center gap-1 ${fileBadgePulse ? "animate-badge-pop" : ""}`}
              >
                📎 {attachedFile.name}
                <button
                  onClick={clearFile}
                  className="ml-0.5 hover:text-red-500"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            )}
            {/* F31: keyboard shortcut hint */}
            <button
              onClick={() => setShowShortcuts(!showShortcuts)}
              className="ml-auto text-[10px] text-muted-foreground/50 hover:text-muted-foreground flex items-center gap-1 transition-colors"
            >
              <Keyboard className="w-3 h-3" /> ⌘K
            </button>
          </div>

          {/* F31: Shortcuts tooltip */}
          {showShortcuts && (
            <div className="mb-2 p-3 rounded-xl border border-border bg-card/90 backdrop-blur-sm text-xs space-y-1 animate-[slideOpen_0.2s_ease_forwards]">
              <p className="font-semibold text-foreground/80 mb-2">
                Keyboard Shortcuts
              </p>
              {[
                ["⌘K", "Focus search"],
                ["Enter", "Search"],
                ["Esc", "Close dropdown"],
                ["⌘V", "Paste & search (long text)"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-muted-foreground">{v}</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border text-[9px] font-mono">
                    {k}
                  </kbd>
                </div>
              ))}
            </div>
          )}

          {/* F13: File image preview */}
          {filePreview && (
            <div className="mb-2 relative w-16 h-16 rounded-xl overflow-hidden border border-border shadow-sm">
              <img
                src={filePreview}
                alt="preview"
                className="w-full h-full object-cover"
              />
              <button
                onClick={clearFile}
                className="absolute top-0.5 right-0.5 w-4 h-4 bg-black/60 rounded-full flex items-center justify-center"
              >
                <X className="w-2.5 h-2.5 text-white" />
              </button>
            </div>
          )}

          {/* Main search box */}
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <div
              className={`relative rounded-2xl transition-all duration-500 ${focused ? "shadow-[0_0_0_2px_rgba(26,122,110,0.3),0_20px_60px_rgba(26,122,110,0.15)]" : "shadow-xl shadow-black/5"} bg-white/80 dark:bg-white/5 backdrop-blur-xl border border-white/60 dark:border-white/10`}
            >
              <Tabs defaultValue="Search" className="w-full">
                <TabsContent value="Search" className="mt-0">
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder={PLACEHOLDERS[placeholderIdx]}
                    value={userSearchInput}
                    onChange={(e) => {
                      setUserSearchInput(e.target.value);
                      setCharCount(e.target.value.length);
                    }}
                    onKeyDown={(e) => e.key === "Enter" && onSearchQuery()}
                    onFocus={() => {
                      setFocused(true);
                      setShowHistory(true);
                    }}
                    onBlur={() => setFocused(false)}
                    onPaste={handlePaste}
                    className="w-full px-5 py-4 bg-transparent outline-none text-foreground placeholder:text-muted-foreground/50 text-sm"
                  />
                </TabsContent>
                <TabsContent value="Research" className="mt-0">
                  <input
                    type="text"
                    placeholder="Research anything deeply..."
                    value={userSearchInput}
                    onChange={(e) => {
                      setUserSearchInput(e.target.value);
                      setCharCount(e.target.value.length);
                    }}
                    onKeyDown={(e) => e.key === "Enter" && onSearchQuery()}
                    onFocus={() => {
                      setFocused(true);
                      setShowHistory(true);
                    }}
                    onBlur={() => setFocused(false)}
                    className="w-full px-5 py-4 bg-transparent outline-none text-foreground placeholder:text-muted-foreground/50 text-sm"
                  />
                </TabsContent>
                <div className="flex items-center justify-between px-3 pb-3 pt-1 border-t border-border/20">
                  <div className="flex items-center gap-0.5">
                    <TabsList className="h-7 bg-muted/40 rounded-lg border border-border/30">
                      <TabsTrigger
                        value="Search"
                        className="text-xs h-6 px-2.5 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
                        onClick={() => setSearchType("search")}
                      >
                        <SearchCheck className="h-3 w-3 mr-1" />
                        Search
                      </TabsTrigger>
                      <TabsTrigger
                        value="Research"
                        className="text-xs h-6 px-2.5 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
                        onClick={() => setSearchType("research")}
                      >
                        <Atom className="h-3 w-3 mr-1" />
                        Research
                      </TabsTrigger>
                    </TabsList>
                    <div className="w-px h-5 bg-border/50 mx-1" />

                    {/* F14: AI Model with color dot */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          className="flex gap-1 items-center text-muted-foreground hover:text-foreground h-8 px-2 rounded-lg"
                        >
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ background: modelColor }}
                          />
                          <Cpu className="h-3.5 w-3.5" />
                          <span className="text-xs hidden sm:inline">
                            {selectedModel.name}
                          </span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        side="bottom"
                        align="start"
                        sideOffset={5}
                        className="w-48 rounded-xl shadow-xl border border-border/50 backdrop-blur-sm"
                      >
                        <DropdownMenuLabel className="text-xs text-muted-foreground">
                          AI Model
                        </DropdownMenuLabel>
                        {AIModelsOption.map((opt) => (
                          <DropdownMenuItem
                            key={opt.id}
                            onClick={() => setSelectedModel(opt)}
                            className={`flex flex-col items-start py-2 cursor-pointer rounded-lg ${selectedModel.id === opt.id ? "bg-teal-50 dark:bg-teal-950/40" : ""}`}
                          >
                            <span className="text-sm font-medium">
                              {opt.name}
                              {selectedModel.id === opt.id ? " ✓" : ""}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {opt.desc}
                            </span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    {/* F15: Web status indicator */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          className="flex gap-1 items-center text-muted-foreground hover:text-foreground h-8 px-2 rounded-lg"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${selectedWebOption.value === "off" ? "bg-red-400" : selectedWebOption.value === "academic" ? "bg-purple-400" : "bg-green-400 animate-pulse"}`}
                          />
                          <Globe className="h-3.5 w-3.5" />
                          <span className="text-xs hidden sm:inline">
                            {selectedWebOption.name}
                          </span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        side="bottom"
                        align="start"
                        sideOffset={5}
                        className="w-44 rounded-xl shadow-xl border border-border/50 backdrop-blur-sm"
                      >
                        <DropdownMenuLabel className="text-xs text-muted-foreground">
                          Web Search
                        </DropdownMenuLabel>
                        {WebOptions.map((opt) => (
                          <DropdownMenuItem
                            key={opt.name}
                            onClick={() => setSelectedWebOption(opt)}
                            className={`flex flex-col items-start py-2 cursor-pointer rounded-lg ${selectedWebOption.name === opt.name ? "bg-teal-50 dark:bg-teal-950/40" : ""}`}
                          >
                            <span className="text-sm font-medium">
                              {opt.name}
                              {selectedWebOption.name === opt.name ? " ✓" : ""}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {opt.desc}
                            </span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    {/* F16: File attach with badge pulse */}
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className={`relative p-1.5 rounded-lg transition-all duration-200 ${attachedFile ? "text-teal-500 bg-teal-50 dark:bg-teal-950/50" : "text-muted-foreground hover:text-foreground hover:bg-accent"}`}
                      title="Attach file (image, PDF, code)"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                      {attachedFile && (
                        <span
                          className={`absolute -top-1 -right-1 w-2 h-2 bg-teal-500 rounded-full ${fileBadgePulse ? "animate-ping" : "animate-pulse"}`}
                        />
                      )}
                    </button>

                    {/* F17: Voice with waveform */}
                    <button
                      onClick={handleVoiceSearch}
                      className={`p-1.5 rounded-lg transition-all duration-200 ${listening ? "text-red-500 bg-red-50 dark:bg-red-950/50" : "text-muted-foreground hover:text-foreground hover:bg-accent"}`}
                    >
                      <Mic className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* F18: char counter + F19: Send with ripple */}
                  <div className="flex items-center gap-2">
                    {charCount > 0 && (
                      <span
                        className={`text-[9px] tabular-nums ${charCount > 200 ? "text-amber-500" : "text-muted-foreground/40"}`}
                      >
                        {charCount}
                      </span>
                    )}
                    <div className="relative">
                      {sendRipple && (
                        <span className="absolute inset-0 rounded-xl animate-ping bg-teal-400/30" />
                      )}
                      <Button
                        onClick={() => onSearchQuery()}
                        disabled={loading}
                        className="h-9 px-5 rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white shadow-lg shadow-teal-500/30 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 relative"
                      >
                        {loading ? (
                          <span className="flex gap-1">
                            {[0, 150, 300].map((d, i) => (
                              <span
                                key={i}
                                className="w-1.5 h-1.5 bg-white rounded-full animate-bounce"
                                style={{ animationDelay: `${d}ms` }}
                              />
                            ))}
                          </span>
                        ) : !userSearchInput ? (
                          <AudioLines className="h-4 w-4" />
                        ) : (
                          <ArrowRight className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </Tabs>
            </div>

            {/* F20: Voice waveform */}
            {listening && (
              <div className="absolute -bottom-8 left-0 right-0 flex items-center justify-center gap-2">
                <div className="flex items-end gap-0.5 h-6">
                  {voiceWave.map((h, i) => (
                    <div
                      key={i}
                      className="w-1 bg-red-500 rounded-full transition-all duration-75"
                      style={{ height: `${h}px` }}
                    />
                  ))}
                </div>
                <p className="text-xs text-red-500 font-medium">Listening...</p>
              </div>
            )}

            {/* F21: Search history dropdown */}
            {showHistory && recentSearches.length > 0 && !userSearchInput && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-card/95 backdrop-blur-md border border-border/50 rounded-2xl shadow-xl z-50 p-2 animate-[slideOpen_0.2s_ease_forwards]">
                <p className="text-[10px] text-muted-foreground font-semibold px-2 mb-1 uppercase tracking-wide">
                  Recent
                </p>
                {recentSearches.slice(0, 5).map((item, i) => (
                  <HistoryItem
                    key={i}
                    item={item}
                    onSelect={(q) => {
                      setUserSearchInput(q);
                      setShowHistory(false);
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* F22: Mood chips with pulse */}
          <div className="mt-3">
            <p className="text-xs text-muted-foreground mb-2.5 px-1 font-semibold flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-gradient-to-r from-purple-400 to-pink-400" />
              Answer Mood
            </p>
            <div className="flex gap-2 flex-wrap">
              {MOODS.map((m) => (
                <button
                  key={m.label}
                  onClick={() => {
                    setSelectedMood(selectedMood?.label === m.label ? null : m);
                    setMoodPulse(m.label);
                    setTimeout(() => setMoodPulse(null), 600);
                  }}
                  className={`text-sm px-4 py-2 rounded-full border transition-all duration-300 font-medium ${selectedMood?.label === m.label ? `bg-gradient-to-r ${m.color} text-white border-transparent shadow-lg scale-110 -translate-y-0.5 ${moodPulse === m.label ? "animate-pulse-glow" : ""}` : "text-foreground/70 border-border hover:bg-accent bg-background/60 backdrop-blur-sm hover:scale-105 hover:-translate-y-0.5"}`}
                >
                  <span className="mr-1">{m.emoji}</span>
                  {m.label}
                </button>
              ))}
            </div>
            {selectedMood && (
              <p className="text-xs text-purple-500 dark:text-purple-400 mt-2 px-1 flex items-center gap-1.5 animate-[fadeIn_0.3s_ease_forwards]">
                <Sparkles className="h-3 w-3" />
                Answer will be {selectedMood.tone}
              </p>
            )}
          </div>

          {/* F23: Trending with badges + shimmer */}
          <div className="mt-3">
            <p className="text-xs text-muted-foreground mb-2.5 px-1 font-semibold flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-amber-500" />
              Trending Now
            </p>
            <div className="flex flex-wrap gap-2">
              {TRENDING.map((topic, i) => (
                <button
                  key={i}
                  onClick={() => onSearchQuery(topic.label)}
                  className="relative text-xs px-3.5 py-2 rounded-full border border-border bg-background/80 dark:bg-background/40 backdrop-blur-sm hover:border-teal-300 dark:hover:border-teal-700 hover:text-teal-600 dark:hover:text-teal-400 hover:-translate-y-1 hover:shadow-md transition-all duration-200 text-foreground/70 overflow-hidden group flex items-center gap-1.5"
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-teal-50 to-transparent dark:from-teal-950/30 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-300" />
                  <span className="relative">{topic.badge}</span>
                  <span className="relative">{topic.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Debate mode */
        <div className="w-full max-w-3xl animate-[fadeInUp_0.4s_ease_forwards]">
          <div className="bg-white/80 dark:bg-white/5 backdrop-blur-xl rounded-2xl p-4 border border-white/60 dark:border-white/10 shadow-xl mb-4">
            <div className="flex gap-3 items-center">
              <span className="text-2xl">⚔️</span>
              <input
                type="text"
                placeholder="Enter a debate topic..."
                value={debateTopic}
                onChange={(e) => setDebateTopic(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleDebate()}
                className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground/50"
              />
              <Button
                onClick={handleDebate}
                disabled={debateLoading || !debateTopic.trim()}
                className="rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 text-white shadow-lg shadow-teal-500/30 hover:-translate-y-0.5 transition-all"
              >
                {debateLoading ? (
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 bg-white rounded-full animate-bounce"
                      style={{ animationDelay: "150ms" }}
                    />
                  </span>
                ) : (
                  "Debate"
                )}
              </Button>
            </div>
          </div>
          {debateResult && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-[fadeInUp_0.4s_ease_forwards]">
              <div className="p-5 rounded-2xl border-2 border-green-200/60 dark:border-green-800/30 bg-gradient-to-br from-green-50 to-emerald-50/50 dark:from-green-950/20 dark:to-emerald-950/10">
                <h3 className="font-bold text-green-700 dark:text-green-400 mb-4 flex items-center gap-2 text-sm">
                  <span className="p-1.5 bg-green-100 dark:bg-green-900/50 rounded-lg">
                    ✅
                  </span>
                  {debateResult.pro?.title}
                </h3>
                <ul className="space-y-2.5">
                  {debateResult.pro?.points?.map((p, i) => (
                    <li
                      key={i}
                      className="text-xs text-foreground/80 flex gap-2.5 leading-relaxed"
                    >
                      <span className="text-green-500 font-bold flex-shrink-0">
                        +
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-5 rounded-2xl border-2 border-red-200/60 dark:border-red-800/30 bg-gradient-to-br from-red-50 to-rose-50/50 dark:from-red-950/20 dark:to-rose-950/10">
                <h3 className="font-bold text-red-700 dark:text-red-400 mb-4 flex items-center gap-2 text-sm">
                  <span className="p-1.5 bg-red-100 dark:bg-red-900/50 rounded-lg">
                    ❌
                  </span>
                  {debateResult.con?.title}
                </h3>
                <ul className="space-y-2.5">
                  {debateResult.con?.points?.map((p, i) => (
                    <li
                      key={i}
                      className="text-xs text-foreground/80 flex gap-2.5 leading-relaxed"
                    >
                      <span className="text-red-500 font-bold flex-shrink-0">
                        -
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ChatInputBox;

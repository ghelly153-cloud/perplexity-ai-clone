"use client";
import { supabase } from "@/services/supabase";
import { useUser } from "@clerk/nextjs";
import React, { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import moment from "moment";
import {
  Search,
  Clock,
  BookOpen,
  ArrowRight,
  Trash2,
  Pin,
  Share2,
  ChevronUp,
  BarChart2,
  Bookmark,
  Sparkles,
  Download,
  CheckSquare,
  Square,
  ChevronDown,
  X,
  CheckCircle,
  Info,
  Zap,
} from "lucide-react";

/* ── helpers ── */
function groupByDate(items) {
  const g = {};
  items.forEach((item) => {
    const d = moment(item.created_at);
    let label = d.isSame(moment(), "day")
      ? "Today"
      : d.isSame(moment().subtract(1, "day"), "day")
        ? "Yesterday"
        : d.isAfter(moment().subtract(7, "days"))
          ? "Last 7 Days"
          : d.isAfter(moment().subtract(30, "days"))
            ? "Last 30 Days"
            : d.format("MMMM YYYY");
    if (!g[label]) g[label] = [];
    g[label].push(item);
  });
  return g;
}

const TOPIC_EMOJIS = [
  [/ai|machine learning|gpt|llm/i, "🤖"],
  [/sport|cricket|football|nba|ipl/i, "⚽"],
  [/finance|stock|crypto|bitcoin|money/i, "💰"],
  [/health|medical|covid|disease/i, "🏥"],
  [/tech|software|code|programming/i, "💻"],
  [/science|space|nasa|physics/i, "🔬"],
  [/news|war|politics|election/i, "📰"],
  [/food|recipe|cook/i, "🍕"],
  [/travel|tour|visit|country/i, "✈️"],
  [/music|song|artist/i, "🎵"],
  [/who|person|lady|she|he|man|woman/i, "👤"],
];
function getEmoji(text = "") {
  for (const [re, emoji] of TOPIC_EMOJIS) if (re.test(text)) return emoji;
  return "🔍";
}

function cleanText(text = "") {
  return text
    .replace(/#{1,6}\s*/g, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .trim();
}

/* ── Count-up hook ── */
function useCountUp(target, duration = 800) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!target) return;
    let start = 0;
    const step = target / (duration / 16);
    const t = setInterval(() => {
      start += step;
      if (start >= target) {
        setVal(target);
        clearInterval(t);
      } else setVal(Math.floor(start));
    }, 16);
    return () => clearInterval(t);
  }, [target]);
  return val;
}

/* ── Reading progress ── */
function ReadingProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const fn = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setP(max > 0 ? (window.scrollY / max) * 100 : 0);
    };
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return <div className="reading-progress" style={{ width: `${p}%` }} />;
}

/* ── Reveal ── */
function Reveal({ children, delay = 0 }) {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVis(true);
          obs.disconnect();
        }
      },
      { threshold: 0.06 },
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{
        opacity: vis ? 1 : 0,
        transform: vis ? "translateY(0)" : "translateY(24px)",
        transition: `opacity 0.45s ${delay}s ease, transform 0.45s ${delay}s ease`,
      }}
    >
      {children}
    </div>
  );
}

/* ── Toast — FIXED: no setState during render ── */
function Toast({ message, type = "success", onDone, onUndo }) {
  const [countdown, setCountdown] = useState(5);
  const doneCalledRef = useRef(false);

  useEffect(() => {
    const iv = setInterval(() => {
      setCountdown((p) => {
        if (p <= 1) {
          clearInterval(iv);
          if (!doneCalledRef.current) {
            doneCalledRef.current = true;
            setTimeout(onDone, 0); // defer to avoid setState-during-render
          }
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, []);

  const c =
    type === "success"
      ? "bg-green-50 dark:bg-green-950/80 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400"
      : type === "info"
        ? "bg-blue-50 dark:bg-blue-950/80 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400"
        : "bg-red-50 dark:bg-red-950/80 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400";

  return (
    <div
      className={`fixed top-4 right-4 z-[999] flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-xl text-sm font-medium animate-fade-in-up ${c}`}
    >
      {type === "success" ? (
        <CheckCircle className="w-4 h-4" />
      ) : (
        <Info className="w-4 h-4" />
      )}
      <span>{message}</span>
      {onUndo && (
        <button
          onClick={() => {
            doneCalledRef.current = true;
            onUndo();
          }}
          className="underline font-bold text-xs"
        >
          Undo ({countdown}s)
        </button>
      )}
      <button
        onClick={() => {
          doneCalledRef.current = true;
          onDone();
        }}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

/* ── Stat card ── */
function StatCard({ icon, label, value, color }) {
  const displayed = useCountUp(value);
  return (
    <div className="flex-1 p-4 rounded-2xl border border-border bg-card/70 backdrop-blur-sm flex flex-col gap-1 min-w-[110px]">
      <div className={`p-2 rounded-xl w-fit ${color}`}>{icon}</div>
      <p className="text-2xl font-bold text-foreground mt-1">{displayed}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

/* ── Activity heatmap ── */
function ActivityHeatmap({ items }) {
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = moment().subtract(13 - i, "days");
    const count = items.filter((x) =>
      moment(x.created_at).isSame(d, "day"),
    ).length;
    return { label: d.format("dd"), count };
  });
  const max = Math.max(...days.map((d) => d.count), 1);
  return (
    <div className="flex items-end gap-1 flex-wrap">
      {days.map((d, i) => (
        <div
          key={i}
          className="flex flex-col items-center gap-1 group relative"
        >
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-card border border-border rounded-lg px-2 py-0.5 text-[9px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all shadow-sm z-10 pointer-events-none">
            {d.count}
          </div>
          <div
            className="w-4 rounded-sm transition-all duration-500"
            style={{
              height: `${Math.max(4, (d.count / max) * 28)}px`,
              background:
                d.count === 0
                  ? "var(--muted, #e5e7eb)"
                  : d.count < 3
                    ? "#5eead4"
                    : d.count < 6
                      ? "#14b8a6"
                      : "#0d9488",
            }}
          />
          <span className="text-[7px] text-muted-foreground">{d.label[0]}</span>
        </div>
      ))}
    </div>
  );
}

/* ── AI Panel ── */
function AIPanel({ searches, bookmarks }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSugg, setLoadingSugg] = useState(false);
  const [clusters, setClusters] = useState([]);
  const router = useRouter();
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (searches.length > 0 && !fetchedRef.current) {
      fetchedRef.current = true;
      buildClusters();
      fetchSuggestions();
    }
  }, [searches.length]);

  const buildClusters = () => {
    const cats = {};
    searches.forEach((s) => {
      const emoji = getEmoji(s.searchInput);
      if (!cats[emoji]) cats[emoji] = { count: 0, sample: s.searchInput };
      cats[emoji].count++;
    });
    setClusters(
      Object.entries(cats)
        .slice(0, 4)
        .map(([emoji, v]) => ({ emoji, ...v })),
    );
  };

  const fetchSuggestions = async () => {
    setLoadingSugg(true);
    try {
      const recent = searches
        .slice(0, 5)
        .map((s) => s.searchInput)
        .join(", ");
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
                content: `Based on these searches: "${recent}", suggest 3 new search topics. Return ONLY JSON array: ["topic1","topic2","topic3"]`,
              },
            ],
            max_tokens: 80,
          }),
        },
      );
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content
        ?.replace(/```json|```/g, "")
        .trim();
      setSuggestions(JSON.parse(text));
    } catch (e) {
      console.log(e);
    }
    setLoadingSugg(false);
  };

  /* FIXED: clean bookmark text + correct count */
  const cleanedBookmarks = bookmarks.map((b) => ({
    ...b,
    displayText:
      cleanText(b.searchinput || "").slice(0, 80) || "Bookmarked answer",
  }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
      {/* AI suggestions */}
      <div className="p-4 rounded-2xl border border-teal-200 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/20">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-teal-500" />
          <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
            AI Suggested For You
          </span>
        </div>
        {loadingSugg ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-7 rounded-full" />
            ))}
          </div>
        ) : suggestions.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => router.push(`/?q=${encodeURIComponent(s)}`)}
                className="text-xs px-3 py-1.5 rounded-full border border-teal-300 dark:border-teal-700 text-teal-700 dark:text-teal-300 bg-white dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/40 hover:-translate-y-0.5 hover:shadow-md transition-all font-medium"
              >
                {s}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Search more to get personalized suggestions.
          </p>
        )}
      </div>

      {/* Saved answers — FIXED count and text */}
      <div className="p-4 rounded-2xl border border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/20">
        <div className="flex items-center gap-2 mb-3">
          <Bookmark className="w-4 h-4 text-purple-500" />
          <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
            Saved Answers
          </span>
          <span className="ml-auto text-[10px] bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded-full border border-purple-200 dark:border-purple-800 font-semibold">
            {cleanedBookmarks.length}
          </span>
        </div>
        {cleanedBookmarks.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No bookmarks yet. Bookmark any AI answer to save it here.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-28 overflow-y-auto">
            {cleanedBookmarks.slice(0, 5).map((b, i) => (
              <button
                key={i}
                onClick={() => router.push(`/search/${b.libid}`)}
                className="w-full text-left text-xs p-2 rounded-xl hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-all text-foreground/80 line-clamp-1 flex items-center gap-2"
              >
                <span className="text-purple-400 flex-shrink-0">⭐</span>
                <span className="truncate">{b.displayText}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Topic clusters */}
      {clusters.length > 0 && (
        <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 md:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
              Your Topic Clusters
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            {clusters.map((c, i) => (
              <div
                key={i}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-amber-950/30 text-xs font-medium text-foreground/80"
              >
                <span className="text-lg">{c.emoji}</span>
                <div>
                  <p className="font-semibold text-foreground line-clamp-1 max-w-[140px]">
                    {c.sample}
                  </p>
                  <p className="text-muted-foreground">{c.count} searches</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Skeleton ── */
function SkeletonCard() {
  return (
    <div className="p-4 rounded-2xl border border-border animate-pulse">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-muted rounded-xl flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-4 w-3/4 rounded-lg" />
          <div className="skeleton h-3 w-1/2 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

/* ── Search Card ── */
function SearchCard({
  item,
  pinned,
  selectMode,
  selected,
  onSelect,
  onPin,
  onDelete,
  onShare,
  onClick,
}) {
  const emoji = getEmoji(item.searchInput || "");
  return (
    <div
      onClick={selectMode ? onSelect : onClick}
      className={`group relative p-4 bg-card/80 backdrop-blur-sm border rounded-2xl cursor-pointer transition-all duration-200
        hover:border-l-4 hover:border-l-teal-500 hover:border-teal-200/50 dark:hover:border-teal-800/50
        hover:shadow-lg hover:shadow-teal-500/5 hover:-translate-y-0.5
        ${selected ? "border-teal-400 bg-teal-50/50 dark:bg-teal-950/20" : "border-border/50"}
        ${pinned ? "border-amber-200 dark:border-amber-800/50" : ""}`}
    >
      <div className="flex items-center gap-4">
        {selectMode && (
          <div className="flex-shrink-0">
            {selected ? (
              <CheckSquare className="w-4 h-4 text-teal-500" />
            ) : (
              <Square className="w-4 h-4 text-muted-foreground" />
            )}
          </div>
        )}
        <div className="p-2.5 bg-muted/60 group-hover:bg-teal-50 dark:group-hover:bg-teal-950/40 rounded-xl transition-all duration-200 flex-shrink-0 border border-border/30 text-lg leading-none">
          {emoji}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm text-foreground group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors line-clamp-1">
            {item.searchInput}
          </h3>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <Clock className="h-3 w-3 text-muted-foreground/40" />
            <span className="text-xs text-muted-foreground">
              {moment(item.created_at).fromNow()}
            </span>
            <span className="text-muted-foreground/20">·</span>
            <span className="text-xs text-muted-foreground/70">
              {moment(item.created_at).format("MMM D, YYYY [at] h:mm A")}
            </span>
            {item.type && item.type !== "search" && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted border border-border text-muted-foreground font-medium capitalize">
                {item.type}
              </span>
            )}
          </div>
        </div>
        {!selectMode && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPin();
              }}
              className={`p-1.5 rounded-lg transition-all ${pinned ? "text-amber-500 bg-amber-50 dark:bg-amber-950/40" : "hover:bg-accent text-muted-foreground hover:text-amber-500"}`}
              title="Pin"
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={(e) => onShare(e, item)}
              className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-teal-500 transition-all"
              title="Share"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={(e) => onDelete(e, item.libid)}
              className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 text-muted-foreground hover:text-red-400 transition-all"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {!selectMode && (
          <ArrowRight className="h-4 w-4 text-muted-foreground/20 group-hover:text-teal-500 group-hover:translate-x-1 transition-all duration-200 flex-shrink-0" />
        )}
      </div>
    </div>
  );
}

/* ── Main Library ── */
export default function Library() {
  const { user } = useUser();
  const [history, setHistory] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [searchFilter, setSearchFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [pinned, setPinned] = useState({});
  const [selected, setSelected] = useState({});
  const [selectMode, setSelectMode] = useState(false);
  const [sortBy, setSortBy] = useState("newest");
  const [typeFilter, setTypeFilter] = useState("All");
  const [dateRange, setDateRange] = useState("All");
  const [collapsed, setCollapsed] = useState({});
  const [showScroll, setShowScroll] = useState(false);
  const [toast, setToast] = useState(null);
  const [undoItem, setUndoItem] = useState(null);
  const router = useRouter();
  const searchRef = useRef(null);

  useEffect(() => {
    if (user) {
      fetchHistory();
      fetchBookmarks();
    }
  }, [user]);

  useEffect(() => {
    const fn = () => setShowScroll(window.scrollY > 300);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    const fn = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("Library")
      .select("*")
      .eq("userEmail", user?.primaryEmailAddress?.emailAddress)
      .order("id", { ascending: false });
    setHistory(data || []);
    setLoading(false);
  };

  const fetchBookmarks = async () => {
    const { data } = await supabase
      .from("Bookmarks")
      .select("*")
      .eq("useremail", user?.primaryEmailAddress?.emailAddress) // FIXED: filter by user
      .order("id", { ascending: false });
    setBookmarks(data || []);
  };

  const handleDelete = async (e, libid) => {
    e.stopPropagation();
    const item = history.find((h) => h.libid === libid);
    setHistory((p) => p.filter((h) => h.libid !== libid));
    setUndoItem(item);
    setToast({ message: "Search deleted", type: "error", undo: true });
    await supabase.from("Library").delete().eq("libid", libid);
    await supabase.from("Chats").delete().eq("libid", libid);
  };

  const handleUndo = async () => {
    if (!undoItem) return;
    setHistory((p) => [undoItem, ...p]);
    setToast(null);
    setUndoItem(null);
  };

  const handlePin = (libid) => {
    setPinned((p) => ({ ...p, [libid]: !p[libid] }));
    setToast({
      message: pinned[libid] ? "Unpinned" : "📌 Pinned to top",
      type: "success",
    });
  };

  const handleShare = (e, item) => {
    e.stopPropagation();
    navigator.clipboard.writeText(
      `${window.location.origin}/search/${item.libid}`,
    );
    setToast({ message: "Link copied!", type: "info" });
  };

  const handleBulkDelete = async () => {
    const ids = Object.keys(selected).filter((k) => selected[k]);
    if (!ids.length) return;
    setHistory((p) => p.filter((h) => !ids.includes(h.libid)));
    setSelected({});
    setSelectMode(false);
    setToast({ message: `Deleted ${ids.length} searches`, type: "error" });
    for (const id of ids) {
      await supabase.from("Library").delete().eq("libid", id);
      await supabase.from("Chats").delete().eq("libid", id);
    }
  };

  const exportCSV = () => {
    const rows = [
      ["Search", "Date"],
      ...history.map((h) => [
        `"${(h.searchInput || "").replace(/"/g, '""')}"`,
        moment(h.created_at).format("YYYY-MM-DD HH:mm"),
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = "library.csv";
    a.click();
  };

  // Stats
  const todayCount = history.filter((h) =>
    moment(h.created_at).isSame(moment(), "day"),
  ).length;
  const streak = (() => {
    let s = 0;
    const d = moment().clone();
    while (history.some((h) => moment(h.created_at).isSame(d, "day"))) {
      s++;
      d.subtract(1, "day");
    }
    return s;
  })();
  const topWord = (() => {
    const freq = {};
    history.forEach((h) =>
      (h.searchInput || "").split(" ").forEach((w) => {
        if (w.length > 3) freq[w] = (freq[w] || 0) + 1;
      }),
    );
    return Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] || "-";
  })();

  // Filter
  let filtered = [...history];
  if (searchFilter)
    filtered = filtered.filter((h) =>
      (h.searchInput || "").toLowerCase().includes(searchFilter.toLowerCase()),
    );
  if (typeFilter !== "All")
    filtered = filtered.filter((h) => h.type === typeFilter.toLowerCase());
  if (dateRange === "Today")
    filtered = filtered.filter((h) =>
      moment(h.created_at).isSame(moment(), "day"),
    );
  else if (dateRange === "Week")
    filtered = filtered.filter((h) =>
      moment(h.created_at).isAfter(moment().subtract(7, "days")),
    );
  else if (dateRange === "Month")
    filtered = filtered.filter((h) =>
      moment(h.created_at).isAfter(moment().subtract(30, "days")),
    );
  if (sortBy === "oldest") filtered = [...filtered].reverse();
  else if (sortBy === "a-z")
    filtered = [...filtered].sort((a, b) =>
      (a.searchInput || "").localeCompare(b.searchInput || ""),
    );

  const pinnedItems = filtered.filter((h) => pinned[h.libid]);
  const unpinned = filtered.filter((h) => !pinned[h.libid]);
  const groups = groupByDate(unpinned);

  const TYPE_FILTERS = ["All", "Search", "Research", "News", "Academic"];
  const DATE_RANGES = ["All", "Today", "Week", "Month"];

  return (
    <div className="relative min-h-screen bg-background">
      {/* Aurora BG */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{ zIndex: 0 }}
      >
        <div
          style={{
            position: "absolute",
            width: 600,
            height: 600,
            borderRadius: "50%",
            top: "-10%",
            left: "-10%",
            opacity: 0.2,
            background: "radial-gradient(circle,#22c55e 0%,transparent 70%)",
            animation: "meshMove 18s ease-in-out infinite alternate",
            filter: "blur(80px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 500,
            height: 500,
            borderRadius: "50%",
            top: "20%",
            right: "-8%",
            opacity: 0.16,
            background: "radial-gradient(circle,#3b82f6 0%,transparent 70%)",
            animation: "meshMove2 22s ease-in-out infinite alternate",
            filter: "blur(80px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 400,
            height: 400,
            borderRadius: "50%",
            bottom: "5%",
            left: "30%",
            opacity: 0.14,
            background: "radial-gradient(circle,#a855f7 0%,transparent 70%)",
            animation: "meshMove 26s ease-in-out infinite alternate-reverse",
            filter: "blur(80px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.012,
            backgroundImage:
              "linear-gradient(rgba(0,0,0,1) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,1) 1px,transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      <ReadingProgress />

      {/* Toast — FIXED */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDone={() => {
            setToast(null);
            setUndoItem(null);
          }}
          onUndo={toast.undo ? handleUndo : null}
        />
      )}

      {showScroll && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-8 right-6 z-50 w-11 h-11 rounded-full bg-gradient-to-br from-teal-500 to-teal-600 text-white shadow-xl shadow-teal-500/40 flex items-center justify-center hover:scale-110 active:scale-95 transition-all animate-fade-in-up"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
      )}

      <div className="relative z-10 max-w-4xl mx-auto px-6 pb-20 mt-16">
        {/* Header */}
        <Reveal>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-teal-500 to-teal-600 shadow-lg shadow-teal-500/25">
                <BookOpen className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-2xl text-foreground">
                  My Library
                </h2>
                <p className="text-xs text-muted-foreground">
                  Your search history · Press ⌘K to search
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 px-3 py-1.5 rounded-full">
                {history.length} searches
              </span>
              <button
                onClick={exportCSV}
                title="Export CSV"
                className="p-2 rounded-xl border border-border hover:border-teal-300 hover:text-teal-600 transition-all hover:bg-teal-50 dark:hover:bg-teal-950/40"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSelectMode((p) => !p)}
                className={`p-2 rounded-xl border transition-all ${selectMode ? "border-teal-400 text-teal-600 bg-teal-50" : "border-border hover:border-teal-300"}`}
              >
                <CheckSquare className="w-4 h-4" />
              </button>
            </div>
          </div>
        </Reveal>

        {/* Stats row */}
        {!loading && history.length > 0 && (
          <Reveal delay={0.05}>
            <div className="flex gap-3 mb-6 flex-wrap">
              <StatCard
                icon={<BarChart2 className="w-4 h-4 text-teal-600" />}
                label="Total searches"
                value={history.length}
                color="bg-teal-50 dark:bg-teal-950/40"
              />
              <StatCard
                icon={<Clock className="w-4 h-4 text-blue-600" />}
                label="Today"
                value={todayCount}
                color="bg-blue-50 dark:bg-blue-950/40"
              />
              <StatCard
                icon={<Zap className="w-4 h-4 text-amber-600" />}
                label="Day streak"
                value={streak}
                color="bg-amber-50 dark:bg-amber-950/40"
              />
              <div className="flex-1 p-4 rounded-2xl border border-border bg-card/70 backdrop-blur-sm min-w-[180px]">
                <p className="text-xs text-muted-foreground mb-2">
                  14-day activity
                </p>
                <ActivityHeatmap items={history} />
              </div>
              <div className="p-4 rounded-2xl border border-border bg-card/70 backdrop-blur-sm flex flex-col gap-1 min-w-[110px]">
                <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 w-fit">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                </div>
                <p className="text-sm font-bold text-foreground mt-1 truncate max-w-[90px]">
                  {topWord}
                </p>
                <p className="text-xs text-muted-foreground">Top topic</p>
              </div>
            </div>
          </Reveal>
        )}

        {/* AI panel */}
        {!loading && history.length > 0 && (
          <Reveal delay={0.1}>
            <AIPanel searches={history} bookmarks={bookmarks} />
          </Reveal>
        )}

        {/* Search + filters */}
        <Reveal delay={0.12}>
          <div className="relative mb-4">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              ref={searchRef}
              placeholder="Filter your searches... (⌘K)"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-border bg-background/60 dark:bg-background/40 backdrop-blur-sm text-sm outline-none focus:border-teal-400/60 focus:ring-4 focus:ring-teal-500/10 transition-all text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex flex-wrap gap-2 mb-4 items-center">
            <span className="text-xs text-muted-foreground font-medium">
              Type:
            </span>
            {TYPE_FILTERS.map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all ${typeFilter === t ? "bg-foreground text-background border-foreground" : "border-border text-muted-foreground hover:border-foreground/30"}`}
              >
                {t}
              </button>
            ))}
            <span className="text-xs text-muted-foreground font-medium ml-2">
              Date:
            </span>
            {DATE_RANGES.map((d) => (
              <button
                key={d}
                onClick={() => setDateRange(d)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all ${dateRange === d ? "bg-foreground text-background border-foreground" : "border-border text-muted-foreground hover:border-foreground/30"}`}
              >
                {d}
              </button>
            ))}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="ml-auto text-xs px-3 py-1.5 rounded-full border border-border bg-background text-muted-foreground outline-none cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="a-z">A-Z</option>
            </select>
          </div>

          {selectMode && (
            <div className="flex items-center gap-2 mb-4 p-3 rounded-xl bg-card/80 border border-border">
              <span className="text-xs text-muted-foreground">
                {Object.values(selected).filter(Boolean).length} selected
              </span>
              <button
                onClick={() => {
                  const all = {};
                  filtered.forEach((h) => (all[h.libid] = true));
                  setSelected(all);
                }}
                className="text-xs text-teal-600 hover:underline"
              >
                Select all
              </button>
              <button
                onClick={handleBulkDelete}
                className="ml-auto text-xs px-3 py-1.5 bg-red-50 dark:bg-red-950/40 text-red-600 border border-red-200 dark:border-red-800 rounded-full hover:bg-red-100 transition-all"
              >
                Delete selected
              </button>
              <button
                onClick={() => {
                  setSelectMode(false);
                  setSelected({});
                }}
                className="text-xs text-muted-foreground"
              >
                Cancel
              </button>
            </div>
          )}
        </Reveal>

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* Pinned */}
        {!loading && pinnedItems.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest flex items-center gap-1">
                📌 Pinned
              </span>
              <div className="flex-1 h-px bg-gradient-to-r from-amber-200 to-transparent" />
            </div>
            <div className="flex flex-col gap-2">
              {pinnedItems.map((item) => (
                <SearchCard
                  key={item.libid}
                  item={item}
                  pinned={!!pinned[item.libid]}
                  selectMode={selectMode}
                  selected={!!selected[item.libid]}
                  onSelect={() =>
                    setSelected((p) => ({ ...p, [item.libid]: !p[item.libid] }))
                  }
                  onPin={() => handlePin(item.libid)}
                  onDelete={handleDelete}
                  onShare={handleShare}
                  onClick={() => router.push(`/search/${item.libid}`)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty */}
        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 animate-fade-in">
            <div className="p-6 bg-muted/40 rounded-3xl mb-4 border border-border/40">
              <BookOpen className="h-12 w-12 text-muted-foreground/20 mx-auto" />
            </div>
            <p className="font-semibold text-muted-foreground">
              {searchFilter ? "No results found" : "Your library is empty"}
            </p>
            <p className="text-xs text-muted-foreground/70 mt-1">
              {searchFilter
                ? "Try a different search term"
                : "Start searching to build your library"}
            </p>
            {!searchFilter && (
              <button
                onClick={() => router.push("/")}
                className="mt-4 text-xs text-teal-600 border border-teal-200 px-5 py-2.5 rounded-full hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-all hover:-translate-y-0.5"
              >
                Start Searching →
              </button>
            )}
            {searchFilter && (
              <button
                onClick={() => setSearchFilter("")}
                className="mt-4 text-xs text-teal-600 border border-teal-200 px-4 py-2 rounded-full hover:bg-teal-50 transition-colors"
              >
                Clear filter
              </button>
            )}
          </div>
        )}

        {/* Grouped history */}
        {!loading &&
          Object.entries(groups).map(([label, items]) => (
            <div key={label} className="mb-8">
              <button
                onClick={() =>
                  setCollapsed((p) => ({ ...p, [label]: !p[label] }))
                }
                className="flex items-center gap-3 mb-3 w-full group"
              >
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest group-hover:text-foreground transition-colors">
                  {label}
                </span>
                <div className="flex-1 h-px bg-gradient-to-r from-border to-transparent" />
                <span className="text-[10px] text-muted-foreground/60 bg-muted px-2 py-0.5 rounded-full">
                  {items.length}
                </span>
                <ChevronDown
                  className={`w-3 h-3 text-muted-foreground transition-transform ${collapsed[label] ? "rotate-180" : ""}`}
                />
              </button>
              {!collapsed[label] && (
                <div className="flex flex-col gap-2">
                  {items.map((item, i) => (
                    <Reveal key={item.libid} delay={i * 0.04}>
                      <SearchCard
                        item={item}
                        pinned={!!pinned[item.libid]}
                        selectMode={selectMode}
                        selected={!!selected[item.libid]}
                        onSelect={() =>
                          setSelected((p) => ({
                            ...p,
                            [item.libid]: !p[item.libid],
                          }))
                        }
                        onPin={() => handlePin(item.libid)}
                        onDelete={handleDelete}
                        onShare={handleShare}
                        onClick={() => router.push(`/search/${item.libid}`)}
                      />
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}

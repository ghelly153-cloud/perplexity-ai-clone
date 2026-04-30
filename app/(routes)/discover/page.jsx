"use client";
import axios from "axios";
import {
  DollarSign,
  Globe,
  Volleyball,
  Star,
  Cpu,
  Palette,
  Tv,
  LayoutGrid,
  List,
  RefreshCw,
  Bookmark,
  Share2,
  ChevronUp,
  Search,
  CheckCircle,
  Info,
  X,
  Clock,
  Sparkles,
  Zap,
} from "lucide-react";
import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/services/supabase";
import { useUser } from "@clerk/nextjs";

const CATEGORY_COLORS = {
  Top: {
    active: "from-teal-500 to-teal-600",
    shadow: "shadow-teal-500/30",
    accent: "#14b8a6",
  },
  "Tech & Science": {
    active: "from-blue-500 to-blue-600",
    shadow: "shadow-blue-500/30",
    accent: "#3b82f6",
  },
  Finance: {
    active: "from-green-500 to-green-600",
    shadow: "shadow-green-500/30",
    accent: "#22c55e",
  },
  "Art & Culture": {
    active: "from-purple-500 to-purple-600",
    shadow: "shadow-purple-500/30",
    accent: "#a855f7",
  },
  Sports: {
    active: "from-orange-500 to-orange-600",
    shadow: "shadow-orange-500/30",
    accent: "#f97316",
  },
  Entertainment: {
    active: "from-pink-500 to-pink-600",
    shadow: "shadow-pink-500/30",
    accent: "#ec4899",
  },
};

const options = [
  { title: "Top", icon: Star },
  { title: "Tech & Science", icon: Cpu },
  { title: "Finance", icon: DollarSign },
  { title: "Art & Culture", icon: Palette },
  { title: "Sports", icon: Volleyball },
  { title: "Entertainment", icon: Tv },
];

const MOODS = [
  { label: "All", filter: () => true },
  { label: "Quick", filter: (i) => (i.content || "").split(" ").length < 80 },
  { label: "Deep", filter: (i) => (i.content || "").split(" ").length >= 80 },
  { label: "Trending", filter: (_, idx) => idx < 4 },
];

const TRUSTED = [
  "wikipedia.org",
  "bbc.com",
  "reuters.com",
  "nature.com",
  ".gov",
  ".edu",
  "britannica.com",
  "who.int",
];
const MEDIUM = [
  "medium.com",
  "forbes.com",
  "techcrunch.com",
  "theguardian.com",
  "nytimes.com",
];

function getTrust(url) {
  try {
    const h = new URL(url).hostname;
    if (TRUSTED.some((d) => h.includes(d)))
      return {
        label: "Trusted",
        color:
          "text-green-600 bg-green-50 dark:bg-green-950/40 border-green-200 dark:border-green-800",
      };
    if (MEDIUM.some((d) => h.includes(d)))
      return {
        label: "Reliable",
        color:
          "text-amber-600 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800",
      };
    return {
      label: "Unknown",
      color:
        "text-gray-500 bg-gray-50 dark:bg-gray-900/40 border-gray-200 dark:border-gray-700",
    };
  } catch {
    return {
      label: "Unknown",
      color: "text-gray-500 bg-gray-100 border-gray-200",
    };
  }
}

function readMins(c = "") {
  return Math.max(1, Math.ceil(c.split(" ").length / 200));
}

/* ── Toast ── */
function Toast({ message, type = "success", onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, []);
  const c =
    type === "success"
      ? "bg-green-50 dark:bg-green-950/80 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400"
      : "bg-blue-50 dark:bg-blue-950/80 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400";
  return (
    <div
      className={`fixed top-4 right-4 z-[999] flex items-center gap-2 px-4 py-3 rounded-2xl border shadow-xl text-sm font-medium animate-fade-in-up ${c}`}
    >
      {type === "success" ? (
        <CheckCircle className="w-4 h-4" />
      ) : (
        <Info className="w-4 h-4" />
      )}
      {message}
    </div>
  );
}

/* ── Ticker ── */
function Ticker({ items }) {
  if (!items.length) return null;
  const t = items.map((i) => i.title).join("   ·   ");
  return (
    <div className="overflow-hidden bg-foreground/5 border-b border-border/30 py-1.5 px-4 flex items-center gap-3">
      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 flex-shrink-0">
        Live
      </span>
      <div className="overflow-hidden flex-1">
        <p
          className="text-xs text-muted-foreground whitespace-nowrap"
          style={{ animation: "marquee 30s linear infinite" }}
        >
          {t}&nbsp;&nbsp;&nbsp;{t}
        </p>
      </div>
    </div>
  );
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
      { threshold: 0.08 },
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      style={{
        opacity: vis ? 1 : 0,
        transform: vis ? "translateY(0)" : "translateY(28px)",
        transition: `opacity 0.5s ${delay}s ease,transform 0.5s ${delay}s ease`,
      }}
    >
      {children}
    </div>
  );
}

/* ── Skeleton ── */
function SkeletonCard({ featured = false }) {
  return (
    <div
      className={`rounded-2xl border border-border overflow-hidden ${featured ? "" : "h-64"}`}
    >
      <div className={`skeleton ${featured ? "h-56" : "h-36"}`} />
      <div className="p-4 space-y-2.5">
        <div className="skeleton h-3 w-1/4 rounded" />
        <div className="skeleton h-4 w-full rounded" />
        <div className="skeleton h-3 w-3/4 rounded" />
      </div>
    </div>
  );
}

/* ── News Card ── */
function NewsCard({
  item,
  featured = false,
  bookmarked,
  onBookmark,
  onShare,
  onRead,
  accent = "#14b8a6",
}) {
  const domain = (() => {
    try {
      return new URL(item.url).hostname;
    } catch {
      return "";
    }
  })();
  const trust = getTrust(item.url);
  const mins = readMins(item.content || "");
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => onRead(item)}
      className={`group relative block rounded-2xl overflow-hidden border border-border bg-card/80 dark:bg-card/60 backdrop-blur-sm
        hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${featured ? "col-span-3" : ""}`}
      style={{ "--accent": accent + "80" }}
    >
      <div
        className={`bg-muted/40 flex items-center justify-center overflow-hidden ${featured ? "h-56" : "h-36"}`}
      >
        <img
          src={
            item.image ||
            `https://www.google.com/s2/favicons?domain=${item.url}&sz=128`
          }
          alt={domain}
          className="max-h-full max-w-full object-contain p-6 group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            e.target.src = `https://www.google.com/s2/favicons?domain=${item.url}&sz=128`;
          }}
        />
      </div>
      <div className="p-4 border-t border-border/40">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span
            className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full border ${trust.color}`}
          >
            {trust.label}
          </span>
          <span className="text-[9px] text-muted-foreground">
            📖 ~{mins} min
          </span>
        </div>
        <h3
          className={`font-bold text-foreground group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors line-clamp-2 ${featured ? "text-lg" : "text-sm"}`}
        >
          {item.title}
        </h3>
        <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">
          {item.content}
        </p>
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1.5">
            <img
              src={`https://www.google.com/s2/favicons?domain=${item.url}&sz=32`}
              width={14}
              height={14}
              className="rounded-full"
            />
            <span className="text-xs text-muted-foreground font-medium truncate max-w-[120px]">
              {domain}
            </span>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onBookmark(item);
              }}
              className={`p-1.5 rounded-lg transition-all ${bookmarked ? "text-pink-500 bg-pink-50 dark:bg-pink-950/40" : "hover:bg-accent text-muted-foreground hover:text-pink-500"}`}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                fill={bookmarked ? "currentColor" : "none"}
              />
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onShare(item);
              }}
              className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-teal-500 transition-all"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </a>
  );
}

/* ── Saved Drawer ── */
function SavedDrawer({ open, onClose, bookmarks, history, onRemove }) {
  const [tab, setTab] = useState("saved");
  if (!open) return null;
  return (
    <>
      <div
        className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="drawer-open fixed right-0 top-0 h-full w-80 bg-background border-l border-border z-50 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h3 className="font-bold text-base text-foreground">
            My Discoveries
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-accent transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex border-b border-border">
          {["saved", "history"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-xs font-semibold transition-all capitalize ${tab === t ? "border-b-2 border-teal-500 text-teal-600 dark:text-teal-400" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t === "saved" ? "Saved" : "History"}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {tab === "saved" &&
            (bookmarks.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center mt-8">
                No saved articles yet
              </p>
            ) : (
              bookmarks.map((b, i) => (
                <div
                  key={i}
                  className="flex gap-2 p-3 rounded-xl border border-border bg-card/60 hover:border-teal-300/50 group transition-all"
                >
                  <img
                    src={
                      b.image ||
                      `https://www.google.com/s2/favicons?domain=${b.url}&sz=64`
                    }
                    className="w-12 h-10 object-cover rounded-lg flex-shrink-0"
                    onError={(e) => {
                      e.target.src = `https://www.google.com/s2/favicons?domain=${b.url}&sz=64`;
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <a
                      href={b.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-foreground hover:text-teal-600 line-clamp-2"
                    >
                      {b.title}
                    </a>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {b.category}
                    </p>
                  </div>
                  <button
                    onClick={() => onRemove(b)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-red-500 transition-all flex-shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))
            ))}
          {tab === "history" &&
            (history.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center mt-8">
                No history yet
              </p>
            ) : (
              history.map((h, i) => (
                <a
                  key={i}
                  href={h.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex gap-2 items-start p-3 rounded-xl border border-border bg-card/60 hover:border-teal-300/50 transition-all"
                >
                  <Clock className="w-3 h-3 text-muted-foreground flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-foreground line-clamp-2 hover:text-teal-600">
                      {h.title}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {h.category}
                    </p>
                  </div>
                </a>
              ))
            ))}
        </div>
      </div>
    </>
  );
}

/* ── AI Suggestions ── */
function AISuggestions({ topCategory, onSelect }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (topCategory) fetchSuggestions();
  }, [topCategory]);

  const fetchSuggestions = async () => {
    setLoading(true);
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
                content: `Based on interest in "${topCategory}", suggest 3 specific news topics to explore. Return ONLY JSON array: ["topic1","topic2","topic3"]`,
              },
            ],
            max_tokens: 100,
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
    setLoading(false);
  };

  if (!topCategory || loading) return null;
  return (
    <div className="mb-6 p-4 rounded-2xl border border-teal-200 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/20 animate-fade-in">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 text-teal-500" />
        <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
          AI suggests for you
        </span>
        <span className="text-[10px] text-muted-foreground">
          Based on your reading history
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((s, i) => (
          <button
            key={i}
            onClick={() => onSelect(s)}
            className="text-xs px-3 py-1.5 rounded-full border border-teal-300 dark:border-teal-700 text-teal-700 dark:text-teal-300 bg-white dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/40 hover:-translate-y-0.5 hover:shadow-md transition-all font-medium"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── Daily Digest ── */
function DailyDigest({ items }) {
  const [open, setOpen] = useState(true);
  if (!items.length || !open) return null;
  const top = items.slice(0, 3);
  return (
    <div className="mb-6 p-4 rounded-2xl border border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/20 animate-fade-in-up">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-purple-500" />
          <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
            Today's Digest
          </span>
          <span className="text-[10px] bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded-full border border-purple-200 dark:border-purple-800 font-semibold">
            Top 3
          </span>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="space-y-2">
        {top.map((item, i) => {
          const domain = (() => {
            try {
              return new URL(item.url).hostname;
            } catch {
              return "";
            }
          })();
          return (
            <a
              key={i}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex gap-2 items-center hover:text-teal-600 dark:hover:text-teal-400 transition-colors group"
            >
              <span className="text-xs font-bold text-purple-400 w-4 flex-shrink-0">
                {i + 1}
              </span>
              <p className="text-xs font-medium text-foreground group-hover:text-teal-600 dark:group-hover:text-teal-400 line-clamp-1 flex-1">
                {item.title}
              </p>
              <span className="text-[10px] text-muted-foreground flex-shrink-0">
                {domain}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

/* ── Main ── */
export default function Discover() {
  const [selected, setSelected] = useState("Top");
  const [tick, setTick] = useState(0);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const [searchFilter, setSearchFilter] = useState("");
  const [showScroll, setShowScroll] = useState(false);
  const [bookmarks, setBookmarks] = useState([]);
  const [bookmarkUrls, setBookmarkUrls] = useState({});
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [visibleCount, setVisibleCount] = useState(10);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedMood, setSelectedMood] = useState("All");
  const [customSearch, setCustomSearch] = useState("");
  const { user } = useUser();
  const router = useRouter();
  const color = CATEGORY_COLORS[selected];

  useEffect(() => {
    fetchNews();
    setVisibleCount(10);
    setSearchFilter("");
  }, [selected]);
  useEffect(() => {
    if (user) loadSaved();
  }, [user]);
  useEffect(() => {
    const fn = () => setShowScroll(window.scrollY > 300);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const fetchNews = async (query = "") => {
    setLoading(true);
    try {
      const r = await axios.post("/api/tavily-search-api", {
        searchInput: query || selected + " Latest News & Updates",
        searchType: "search",
      });
      setNews(r.data?.results || []);
      setLastUpdated(new Date());
    } catch (e) {
      console.log(e);
    }
    setLoading(false);
  };

  const loadSaved = async () => {
    const { data: bm } = await supabase
      .from("DiscoverBookmarks")
      .select("*")
      .eq("useremail", user?.primaryEmailAddress?.emailAddress)
      .order("id", { ascending: false });
    const { data: hist } = await supabase
      .from("DiscoverHistory")
      .select("*")
      .eq("useremail", user?.primaryEmailAddress?.emailAddress)
      .order("id", { ascending: false })
      .limit(20);
    if (bm) {
      setBookmarks(bm);
      const u = {};
      bm.forEach((b) => (u[b.url] = true));
      setBookmarkUrls(u);
    }
    if (hist) setHistory(hist);
  };

  const handleBookmark = async (item) => {
    const isNow = !bookmarkUrls[item.url];
    if (isNow) {
      const row = {
        useremail: user?.primaryEmailAddress?.emailAddress,
        url: item.url,
        title: item.title,
        image: item.image || "",
        category: selected,
      };
      setBookmarks((p) => [row, ...p]);
      setBookmarkUrls((p) => ({ ...p, [item.url]: true }));
      setToast({ message: "Saved to discoveries!", type: "success" });
      if (user) await supabase.from("DiscoverBookmarks").insert([row]);
    } else {
      setBookmarks((p) => p.filter((b) => b.url !== item.url));
      setBookmarkUrls((p) => {
        const n = { ...p };
        delete n[item.url];
        return n;
      });
      setToast({ message: "Removed from saved", type: "info" });
      if (user)
        await supabase
          .from("DiscoverBookmarks")
          .delete()
          .eq("url", item.url)
          .eq("useremail", user?.primaryEmailAddress?.emailAddress);
    }
  };

  const handleRead = async (item) => {
    const row = {
      useremail: user?.primaryEmailAddress?.emailAddress,
      url: item.url,
      title: item.title,
      category: selected,
    };
    setHistory((p) => [row, ...p.slice(0, 19)]);
    if (user) {
      try {
        await supabase.from("DiscoverHistory").insert([row]);
      } catch (e) {
        console.log(e); // optional (good for debugging)
      }
    }
  };

  const handleShare = (item) => {
    navigator.clipboard.writeText(item.url);
    setToast({ message: "Link copied!", type: "info" });
  };
  const handleRemoveBookmark = async (b) => {
    setBookmarks((p) => p.filter((x) => x.url !== b.url));
    setBookmarkUrls((p) => {
      const n = { ...p };
      delete n[b.url];
      return n;
    });
    if (user)
      await supabase.from("DiscoverBookmarks").delete().eq("url", b.url);
  };

  const topCategory =
    history.length > 0
      ? Object.entries(
          history.reduce(
            (a, h) => ({ ...a, [h.category]: (a[h.category] || 0) + 1 }),
            {},
          ),
        ).sort((a, b) => b[1] - a[1])[0]?.[0]
      : null;

  const moodFn =
    MOODS.find((m) => m.label === selectedMood)?.filter || (() => true);
  const filtered = news.filter(
    (n, i) =>
      moodFn(n, i) &&
      (!searchFilter ||
        (n.title || "").toLowerCase().includes(searchFilter.toLowerCase()) ||
        (n.content || "").toLowerCase().includes(searchFilter.toLowerCase())),
  );
  const visible = filtered.slice(0, visibleCount);

  const chunks = [];
  let ci = 0;
  while (ci < visible.length) {
    chunks.push({ type: "featured", item: visible[ci] });
    ci++;
    if (ci < visible.length) {
      chunks.push({ type: "grid", items: visible.slice(ci, ci + 3) });
      ci += 3;
    }
  }

  return (
    <div className="relative min-h-screen bg-background">
      {/* Aurora — full viewport */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{ zIndex: 0 }}
      >
        <div
          style={{
            position: "absolute",
            width: 700,
            height: 700,
            borderRadius: "50%",
            top: "-20%",
            right: "-15%",
            opacity: 0.18,
            background: `radial-gradient(circle, ${color.accent} 0%, transparent 70%)`,
            animation: "meshMove 20s ease-in-out infinite alternate",
            filter: "blur(90px)",
            transition: "background 0.8s ease",
          }}
        />

        <div
          style={{
            position: "absolute",
            width: 500,
            height: 500,
            borderRadius: "50%",
            bottom: "-10%",
            left: "-10%",
            opacity: 0.15,
            background: "radial-gradient(circle,#6366f1 0%,transparent 70%)",
            animation: "meshMove2 25s ease-in-out infinite alternate",
            filter: "blur(90px)",
          }}
        />

        <div
          style={{
            position: "absolute",
            width: 400,
            height: 400,
            borderRadius: "50%",
            top: "40%",
            left: "30%",
            opacity: 0.1,
            background: `radial-gradient(circle, ${color.accent} 0%, transparent 70%)`,
            animation: "meshMove 18s ease-in-out infinite alternate 3s",
            filter: "blur(80px)",
            transition: "background 0.8s ease",
          }}
        />

        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.015,
            backgroundImage:
              "linear-gradient(rgba(0,0,0,1) 1px,transparent 1px), linear-gradient(90deg,rgba(0,0,0,1) 1px,transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      {/* ✅ EVERYTHING BELOW MUST BE INSIDE RETURN */}

      <ReadingProgress />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onDone={() => setToast(null)}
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

      <SavedDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        bookmarks={bookmarks}
        history={history}
        onRemove={handleRemoveBookmark}
      />

      {/* Ticker */}
      <div className="relative z-20 mt-16">
        <Ticker items={news.slice(0, 6)} />
      </div>

      {/* Main centered container */}
      <div className="relative z-10 max-w-5xl mx-auto px-6 pb-20">
        {/* Header */}
        <div className="flex items-center justify-between pt-6 mb-4 animate-fade-in-up">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-2xl bg-gradient-to-br ${color.active} shadow-lg ${color.shadow} transition-all duration-500`}
            >
              <Globe className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-2xl text-foreground">Discover</h2>
              <p className="text-xs text-muted-foreground">
                {lastUpdated
                  ? (() => {
                      const mins = Math.floor(
                        (Date.now() - lastUpdated) / 60000,
                      );
                      return Math.floor((Date.now() - lastUpdated) / 60000) ===
                        0
                        ? "Updated just now"
                        : `Updated ${Math.floor((Date.now() - lastUpdated) / 60000)} min ago`;
                    })()
                  : "Loading..."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!loading && news.length > 0 && (
              <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 px-3 py-1.5 rounded-full">
                {filtered.length} results
              </span>
            )}
            {/* Saved drawer trigger */}
            <button
              onClick={() => setDrawerOpen(true)}
              className={`relative p-2 rounded-xl border border-border hover:border-pink-300 hover:text-pink-500 transition-all hover:bg-pink-50 dark:hover:bg-pink-950/40`}
            >
              <Bookmark className="w-4 h-4" />
              {bookmarks.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-pink-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold">
                  {bookmarks.length}
                </span>
              )}
            </button>
            <div className="flex bg-muted/50 border border-border rounded-xl p-1 gap-0.5">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition-all ${viewMode === "grid" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-lg transition-all ${viewMode === "list" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => fetchNews()}
              disabled={loading}
              className="p-2 rounded-xl border border-border hover:border-teal-300 hover:text-teal-600 transition-all hover:bg-teal-50 dark:hover:bg-teal-950/40"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        {/* Search bar */}
        <div className="relative mb-4">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            placeholder={`Search ${selected} news...`}
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background/60 dark:bg-background/40 backdrop-blur-sm text-sm outline-none focus:border-teal-300 dark:focus:border-teal-700 focus:ring-2 focus:ring-teal-500/10 transition-all text-foreground placeholder:text-muted-foreground"
          />
        </div>

        {/* Category chips */}
        <div className="flex flex-wrap gap-2 mb-5">
          {options.map((opt, idx) => {
            const c = CATEGORY_COLORS[opt.title];
            const isActive = selected === opt.title;
            return (
              <button
                key={idx}
                onClick={() => setSelected(opt.title)}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 overflow-hidden group
          ${
            isActive
              ? `bg-gradient-to-r ${c.active} text-white shadow-lg ${c.shadow} scale-105`
              : `bg-card/80 border border-border text-foreground/70 
                 hover:bg-gradient-to-r ${c.active} 
                 hover:text-white 
                 hover:scale-105 hover:-translate-y-0.5 
                 hover:shadow-lg ${c.shadow}
                 backdrop-blur-sm`
          }`}
              >
                {!isActive && (
                  <span className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                )}
                <opt.icon className="w-4 h-4 relative z-10" />
                <span className="relative z-10">{opt.title}</span>
              </button>
            );
          })}
        </div>

        {/* Mood filter */}
        <div className="flex items-center gap-2 mb-5 flex-wrap">
          <span className="text-xs text-muted-foreground font-medium">
            Filter:
          </span>
          {MOODS.map((m) => (
            <button
              key={m.label}
              onClick={() => setSelectedMood(m.label)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-200 font-medium ${selectedMood === m.label ? "bg-foreground text-background border-foreground" : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground"}`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* AI suggestions */}
        {topCategory && (
          <AISuggestions
            topCategory={topCategory}
            onSelect={(q) => {
              setCustomSearch(q);
              fetchNews(q);
            }}
          />
        )}

        {/* Daily digest */}
        {!loading && <DailyDigest items={news} />}

        {/* Skeleton */}
        {loading && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <SkeletonCard featured />
            </div>
            <div className="grid grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </div>
        )}

        {/* Grid view */}
        {!loading && filtered.length > 0 && viewMode === "grid" && (
          <div className="space-y-4">
            {chunks.map((chunk, idx) =>
              chunk.type === "featured" ? (
                <Reveal key={idx} delay={0}>
                  <div className="grid grid-cols-3 gap-4">
                    <NewsCard
                      item={chunk.item}
                      featured
                      accent={color.accent}
                      bookmarked={!!bookmarkUrls[chunk.item.url]}
                      onBookmark={handleBookmark}
                      onShare={handleShare}
                      onRead={handleRead}
                    />
                  </div>
                </Reveal>
              ) : (
                <div key={idx} className="grid grid-cols-3 gap-4">
                  {chunk.items.map((item, i) => (
                    <Reveal key={i} delay={i * 0.08}>
                      <NewsCard
                        item={item}
                        accent={color.accent}
                        bookmarked={!!bookmarkUrls[item.url]}
                        onBookmark={handleBookmark}
                        onShare={handleShare}
                        onRead={handleRead}
                      />
                    </Reveal>
                  ))}
                </div>
              ),
            )}
          </div>
        )}

        {/* List view */}
        {!loading && filtered.length > 0 && viewMode === "list" && (
          <div className="flex flex-col gap-3">
            {visible.map((item, idx) => {
              const domain = (() => {
                try {
                  return new URL(item.url).hostname;
                } catch {
                  return "";
                }
              })();
              const trust = getTrust(item.url);
              return (
                <Reveal key={idx} delay={idx * 0.04}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleRead(item)}
                    className="group flex gap-4 p-4 rounded-2xl border border-border bg-card/80 backdrop-blur-sm hover:border-teal-300/50 dark:hover:border-teal-700/50 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <img
                      src={
                        item.image ||
                        `https://www.google.com/s2/favicons?domain=${item.url}&sz=64`
                      }
                      alt={domain}
                      className="w-20 h-16 object-cover rounded-xl flex-shrink-0"
                      onError={(e) => {
                        e.target.src = `https://www.google.com/s2/favicons?domain=${item.url}&sz=64`;
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full border ${trust.color}`}
                        >
                          {trust.label}
                        </span>
                        <span className="text-[9px] text-muted-foreground">
                          📖 ~{readMins(item.content || "")} min
                        </span>
                      </div>
                      <h3 className="font-semibold text-sm text-foreground group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                        {item.content}
                      </p>
                      <div className="flex items-center gap-1.5 mt-2">
                        <img
                          src={`https://www.google.com/s2/favicons?domain=${item.url}&sz=32`}
                          width={12}
                          height={12}
                          className="rounded-full"
                        />
                        <span className="text-xs text-muted-foreground">
                          {domain}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleBookmark(item);
                        }}
                        className={`p-1.5 rounded-lg ${bookmarkUrls[item.url] ? "text-pink-500" : "text-muted-foreground hover:text-pink-500"} hover:bg-accent transition-all`}
                      >
                        <Bookmark
                          className="w-3.5 h-3.5"
                          fill={
                            bookmarkUrls[item.url] ? "currentColor" : "none"
                          }
                        />
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleShare(item);
                        }}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-teal-500 hover:bg-accent transition-all"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </a>
                </Reveal>
              );
            })}
          </div>
        )}

        {/* Load more */}
        {!loading && visibleCount < filtered.length && (
          <div className="flex justify-center mt-8">
            <button
              onClick={() => setVisibleCount((p) => p + 6)}
              className="px-6 py-2.5 rounded-full border border-teal-300 dark:border-teal-700 text-teal-600 dark:text-teal-400 text-sm font-medium hover:bg-teal-50 dark:hover:bg-teal-950/50 transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              Load more ↓
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-28 animate-fade-in">
            <div className="p-6 bg-muted/40 rounded-3xl mb-4">
              <Globe className="w-12 h-12 text-muted-foreground/30 mx-auto" />
            </div>
            <p className="font-semibold text-muted-foreground">
              {searchFilter ? "No results match your filter" : "No news found"}
            </p>
            {searchFilter && (
              <button
                onClick={() => setSearchFilter("")}
                className="mt-4 text-xs text-teal-600 border border-teal-200 px-4 py-2 rounded-full hover:bg-teal-50 dark:hover:bg-teal-950 transition-colors"
              >
                Clear filter
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

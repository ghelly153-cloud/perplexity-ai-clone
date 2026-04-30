"use client";
import { supabase } from "@/services/supabase";
import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import moment from "moment";
import {
  User,
  Search,
  BarChart2,
  Calendar,
  Mail,
  Award,
  Flame,
  Clock,
  Bookmark,
  Star,
  Zap,
  TrendingUp,
  Shield,
} from "lucide-react";

/* ── Count-up ── */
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

/* ── Stat mini card ── */
function MiniStat({ icon, label, value, color }) {
  const count = useCountUp(typeof value === "number" ? value : 0);
  return (
    <div
      className={`flex flex-col gap-1 p-4 rounded-2xl border border-border bg-card/70 backdrop-blur-sm`}
    >
      <div className={`p-2 rounded-xl w-fit ${color}`}>{icon}</div>
      <p className="text-2xl font-bold text-foreground mt-1">
        {typeof value === "number" ? count : value}
      </p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

/* ── Achievement Badge ── */
const BADGES = [
  {
    id: "first",
    icon: "🚀",
    label: "First Search",
    desc: "Made your first search",
    req: (h) => h.length >= 1,
  },
  {
    id: "ten",
    icon: "🔟",
    label: "10 Searches",
    desc: "Completed 10 searches",
    req: (h) => h.length >= 10,
  },
  {
    id: "fifty",
    icon: "⚡",
    label: "Power User",
    desc: "50+ searches done",
    req: (h) => h.length >= 50,
  },
  {
    id: "streak3",
    icon: "🔥",
    label: "3-Day Streak",
    desc: "Searched 3 days in a row",
    req: (_, streak) => streak >= 3,
  },
  {
    id: "streak7",
    icon: "🏆",
    label: "Week Warrior",
    desc: "7-day search streak",
    req: (_, streak) => streak >= 7,
  },
  {
    id: "explorer",
    icon: "🌍",
    label: "Explorer",
    desc: "Used 3+ search types",
    req: (h) => new Set(h.map((x) => x.type)).size >= 3,
  },
  {
    id: "night",
    icon: "🌙",
    label: "Night Owl",
    desc: "Searched after midnight",
    req: (h) =>
      h.some(
        (x) =>
          moment(x.created_at).hour() >= 0 && moment(x.created_at).hour() < 5,
      ),
  },
  {
    id: "curious",
    icon: "🤔",
    label: "Curious Mind",
    desc: "25+ unique topics",
    req: (h) => new Set(h.map((x) => x.searchInput?.split(" ")[0])).size >= 25,
  },
];

function BadgeCard({ badge, earned, delay }) {
  return (
    <div
      className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all duration-300
        ${
          earned
            ? "border-teal-200 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/20 animate-badge-pop"
            : "border-border bg-muted/30 opacity-40 grayscale"
        }`}
      style={{ animationDelay: `${delay}s`, animationFillMode: "backwards" }}
    >
      <span className="text-2xl">{badge.icon}</span>
      <p className="text-xs font-bold text-center text-foreground leading-tight">
        {badge.label}
      </p>
      <p className="text-[9px] text-muted-foreground text-center leading-tight">
        {badge.desc}
      </p>
      {earned && (
        <span className="text-[9px] bg-teal-500 text-white px-2 py-0.5 rounded-full font-bold">
          Earned ✓
        </span>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { user } = useUser();
  const [history, setHistory] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    const [{ data: lib }, { data: bm }] = await Promise.all([
      supabase
        .from("Library")
        .select("*")
        .eq("userEmail", user?.primaryEmailAddress?.emailAddress)
        .order("created_at", { ascending: true }),
      supabase
        .from("Bookmarks")
        .select("*")
        .eq("useremail", user?.primaryEmailAddress?.emailAddress)
        .order("id", { ascending: false })
        .limit(5),
    ]);
    setHistory(lib || []);
    setBookmarks(bm || []);
    setLoading(false);
  };

  // ── Stats ──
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

  // ── Last 7 days chart ──
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const day = moment().subtract(6 - i, "days");
    return {
      label: day.format("ddd"),
      count: history.filter((h) => moment(h.created_at).isSame(day, "day"))
        .length,
    };
  });
  const maxCount = Math.max(...last7.map((d) => d.count), 1);

  // ── Top topics ──
  const wordFreq = {};
  history.forEach((h) => {
    (h.searchInput?.toLowerCase().split(" ") || []).forEach((w) => {
      if (w.length > 3) wordFreq[w] = (wordFreq[w] || 0) + 1;
    });
  });
  const topTopics = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  // ── Category breakdown ──
  const catCount = {};
  history.forEach((h) => {
    const t = h.type || "search";
    catCount[t] = (catCount[t] || 0) + 1;
  });
  const cats = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
  const catColors = {
    search: "#14b8a6",
    research: "#6366f1",
    news: "#f97316",
    academic: "#a855f7",
  };

  // ── Most active hour ──
  const hourFreq = {};
  history.forEach((h) => {
    const hr = moment(h.created_at).hour();
    hourFreq[hr] = (hourFreq[hr] || 0) + 1;
  });
  const peakHour = Object.entries(hourFreq).sort((a, b) => b[1] - a[1])[0];
  const peakLabel = peakHour
    ? `${moment().startOf("day").add(parseInt(peakHour[0]), "hours").format("h A")} – ${moment()
        .startOf("day")
        .add(parseInt(peakHour[0]) + 1, "hours")
        .format("h A")}`
    : "—";

  // ── Badges ──
  const earnedBadges = BADGES.filter((b) => b.req(history, streak));

  if (loading)
    return (
      <div className="mt-16 px-10 md:px-20 lg:px-36 xl:px-52 pb-20">
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 skeleton rounded-3xl" />
          ))}
        </div>
      </div>
    );

  return (
    <div className="relative min-h-screen bg-background overflow-hidden">
      {/* Aurora */}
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
            top: "-15%",
            left: "-10%",
            opacity: 0.25,
            background: "radial-gradient(circle, #22c55e 0%, transparent 65%)",
            animation: "meshMove 20s ease-in-out infinite alternate",
            filter: "blur(80px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 600,
            height: 600,
            borderRadius: "50%",
            top: "10%",
            right: "-12%",
            opacity: 0.22,
            background: "radial-gradient(circle, #3b82f6 0%, transparent 65%)",
            animation: "meshMove2 24s ease-in-out infinite alternate",
            filter: "blur(80px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 500,
            height: 500,
            borderRadius: "50%",
            bottom: "-5%",
            left: "35%",
            opacity: 0.2,
            background: "radial-gradient(circle, #a855f7 0%, transparent 65%)",
            animation: "meshMove 28s ease-in-out infinite alternate-reverse",
            filter: "blur(80px)",
          }}
        />
      </div>

      <div className="mt-16 px-10 md:px-20 lg:px-36 xl:px-52 pb-20 relative z-10 space-y-6">
        {/* ── Profile Card ── */}
        <div className="bg-card/80 backdrop-blur-sm border border-border rounded-3xl p-8 flex flex-col sm:flex-row items-center gap-6 shadow-sm animate-fade-in-up">
          <div className="relative">
            {user?.imageUrl ? (
              <img
                src={user.imageUrl}
                className="w-24 h-24 rounded-full border-4 border-teal-200 dark:border-teal-800 shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-teal-50 dark:bg-teal-950/40 border-4 border-teal-200 dark:border-teal-800 flex items-center justify-center">
                <User className="h-12 w-12 text-teal-400" />
              </div>
            )}
            <span className="absolute bottom-0 right-0 w-5 h-5 bg-green-400 border-2 border-card rounded-full shadow" />
          </div>

          <div className="flex-1 text-center sm:text-left">
            <h2 className="font-bold text-2xl text-foreground">
              {user?.fullName || "User"}
            </h2>
            <div className="flex items-center justify-center sm:justify-start gap-2 mt-1 text-muted-foreground text-sm">
              <Mail className="h-3.5 w-3.5" />
              <span>{user?.primaryEmailAddress?.emailAddress}</span>
            </div>
            <div className="flex items-center justify-center sm:justify-start gap-2 mt-1 text-muted-foreground text-sm">
              <Calendar className="h-3.5 w-3.5" />
              <span>Joined {moment(user?.createdAt).format("MMMM YYYY")}</span>
            </div>
            <div className="flex items-center justify-center sm:justify-start gap-2 mt-2">
              <span className="text-xs bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-600 dark:text-teal-400 px-3 py-1 rounded-full font-medium">
                🏅 {earnedBadges.length}/{BADGES.length} badges
              </span>
              {streak >= 3 && (
                <span className="text-xs bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 text-orange-600 dark:text-orange-400 px-3 py-1 rounded-full font-medium">
                  🔥 {streak}-day streak
                </span>
              )}
            </div>
          </div>

          <div className="flex gap-3 text-center flex-wrap justify-center">
            <div className="bg-teal-50 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-800 rounded-2xl px-5 py-4">
              <p className="text-2xl font-bold text-teal-600 dark:text-teal-400">
                {history.length}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Total Searches
              </p>
            </div>
            <div className="bg-purple-50 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-800 rounded-2xl px-5 py-4">
              <p className="text-2xl font-bold text-purple-500">{todayCount}</p>
              <p className="text-xs text-muted-foreground mt-1">Today</p>
            </div>
            <div className="bg-orange-50 dark:bg-orange-950/40 border border-orange-100 dark:border-orange-800 rounded-2xl px-5 py-4">
              <p className="text-2xl font-bold text-orange-500">{streak}</p>
              <p className="text-xs text-muted-foreground mt-1">Day Streak</p>
            </div>
          </div>
        </div>

        {/* ── Quick stats row ── */}
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-in-up"
          style={{ animationDelay: "0.05s" }}
        >
          <MiniStat
            icon={<Bookmark className="w-4 h-4 text-pink-600" />}
            label="Bookmarks"
            value={bookmarks.length}
            color="bg-pink-50 dark:bg-pink-950/40"
          />
          <MiniStat
            icon={<Clock className="w-4 h-4 text-blue-600" />}
            label="Peak Hour"
            value={peakLabel}
            color="bg-blue-50 dark:bg-blue-950/40"
          />
          <MiniStat
            icon={<TrendingUp className="w-4 h-4 text-green-600" />}
            label="This Week"
            value={last7.reduce((a, d) => a + d.count, 0)}
            color="bg-green-50 dark:bg-green-950/40"
          />
          <MiniStat
            icon={<Star className="w-4 h-4 text-amber-600" />}
            label="Badges Earned"
            value={earnedBadges.length}
            color="bg-amber-50 dark:bg-amber-950/40"
          />
        </div>

        {/* ── Activity Chart ── */}
        <div
          className="bg-card/80 backdrop-blur-sm border border-border rounded-3xl p-6 shadow-sm animate-fade-in-up"
          style={{ animationDelay: "0.1s" }}
        >
          <div className="flex items-center gap-2 mb-6">
            <BarChart2 className="h-5 w-5 text-teal-500" />
            <h3 className="font-semibold text-lg text-foreground">
              Searches — Last 7 Days
            </h3>
          </div>
          <div className="flex items-end gap-3 h-40">
            {last7.map((day, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                  {day.count || ""}
                </span>
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-teal-500/40 to-teal-300/20 hover:from-teal-500 hover:to-teal-400 transition-all duration-500"
                  style={{
                    height: `${(day.count / maxCount) * 100}%`,
                    minHeight: day.count ? 8 : 4,
                  }}
                />
                <span className="text-xs text-muted-foreground">
                  {day.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Category Breakdown ── */}
        {cats.length > 1 && (
          <div
            className="bg-card/80 backdrop-blur-sm border border-border rounded-3xl p-6 shadow-sm animate-fade-in-up"
            style={{ animationDelay: "0.15s" }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Zap className="h-5 w-5 text-purple-500" />
              <h3 className="font-semibold text-lg text-foreground">
                Search Categories
              </h3>
            </div>
            <div className="space-y-3">
              {cats.map(([cat, count], i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs font-medium text-muted-foreground w-20 capitalize">
                    {cat}
                  </span>
                  <div className="flex-1 bg-muted rounded-full h-2.5 overflow-hidden">
                    <div
                      className="h-2.5 rounded-full transition-all duration-700"
                      style={{
                        width: `${(count / history.length) * 100}%`,
                        background: catColors[cat] || "#6b7280",
                        animationDelay: `${i * 0.1}s`,
                      }}
                    />
                  </div>
                  <span className="text-xs font-bold text-foreground w-8 text-right">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Achievements ── */}
        <div
          className="bg-card/80 backdrop-blur-sm border border-border rounded-3xl p-6 shadow-sm animate-fade-in-up"
          style={{ animationDelay: "0.2s" }}
        >
          <div className="flex items-center gap-2 mb-4">
            <Award className="h-5 w-5 text-amber-500" />
            <h3 className="font-semibold text-lg text-foreground">
              Achievements
            </h3>
            <span className="ml-auto text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 px-2.5 py-1 rounded-full font-semibold">
              {earnedBadges.length}/{BADGES.length} earned
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {BADGES.map((badge, i) => (
              <BadgeCard
                key={badge.id}
                badge={badge}
                earned={earnedBadges.some((b) => b.id === badge.id)}
                delay={i * 0.05}
              />
            ))}
          </div>
        </div>

        {/* ── Recent Bookmarks ── */}
        {bookmarks.length > 0 && (
          <div
            className="bg-card/80 backdrop-blur-sm border border-border rounded-3xl p-6 shadow-sm animate-fade-in-up"
            style={{ animationDelay: "0.25s" }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Bookmark className="h-5 w-5 text-pink-500" />
              <h3 className="font-semibold text-lg text-foreground">
                Recent Bookmarks
              </h3>
            </div>
            <div className="space-y-2">
              {bookmarks.map((b, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-teal-300/50 hover:bg-teal-50/30 dark:hover:bg-teal-950/20 transition-all group"
                >
                  <span className="text-pink-400 flex-shrink-0">❤️</span>
                  <p className="text-sm text-foreground group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors line-clamp-1 flex-1">
                    {(b.searchinput || "Bookmarked answer").slice(0, 80)}
                  </p>
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">
                    {moment(b.created_at).fromNow()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Top Topics ── */}
        {topTopics.length > 0 && (
          <div
            className="bg-card/80 backdrop-blur-sm border border-border rounded-3xl p-6 shadow-sm animate-fade-in-up"
            style={{ animationDelay: "0.3s" }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Search className="h-5 w-5 text-purple-500" />
              <h3 className="font-semibold text-lg text-foreground">
                Top Topics
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {topTopics.map(([word, count], i) => (
                <span
                  key={i}
                  className="bg-purple-50 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-800 text-purple-600 dark:text-purple-400 text-sm font-medium px-4 py-2 rounded-full"
                >
                  {word} <span className="text-purple-300 ml-1">×{count}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ── Account Info ── */}
        <div
          className="bg-card/80 backdrop-blur-sm border border-border rounded-3xl p-6 shadow-sm animate-fade-in-up"
          style={{ animationDelay: "0.35s" }}
        >
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-5 w-5 text-teal-500" />
            <h3 className="font-semibold text-lg text-foreground">
              Account Info
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: "Full Name", value: user?.fullName || "—" },
              {
                label: "Email",
                value: user?.primaryEmailAddress?.emailAddress || "—",
              },
              {
                label: "Member Since",
                value: moment(user?.createdAt).format("DD MMM YYYY"),
              },
              {
                label: "Last Active",
                value: history.length
                  ? moment(history[history.length - 1]?.created_at).fromNow()
                  : "—",
              },
            ].map((row, i) => (
              <div
                key={i}
                className="flex flex-col gap-1 p-3 rounded-xl bg-muted/30 border border-border"
              >
                <p className="text-xs text-muted-foreground font-medium">
                  {row.label}
                </p>
                <p className="text-sm font-semibold text-foreground truncate">
                  {row.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

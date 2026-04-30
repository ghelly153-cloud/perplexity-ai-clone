"use client";
import React, { useEffect, useState, useRef } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Compass,
  GalleryHorizontalEnd,
  Search,
  LogIn,
  User,
  Moon,
  Sun,
  Sparkles,
  Zap,
  X,
  ChevronLeft,
  ChevronRight,
  Bell,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SignUpButton, UserButton, useUser, useClerk } from "@clerk/nextjs";
import { supabase } from "@/services/supabase";

const MenuOptions = [
  {
    title: "Home",
    icon: Search,
    path: "/",
    color: "text-teal-500",
    bg: "bg-teal-500/10",
    key: "1",
  },
  {
    title: "Discover",
    icon: Compass,
    path: "/discover",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    key: "2",
  },
  {
    title: "Library",
    icon: GalleryHorizontalEnd,
    path: "/library",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
    key: "3",
  },
  {
    title: "Profile",
    icon: User,
    path: "/profile",
    color: "text-orange-500",
    bg: "bg-orange-500/10",
    key: "4",
  },
];

const ACCENT_COLORS = [
  { name: "teal", val: "#14b8a6" },
  { name: "blue", val: "#3b82f6" },
  { name: "purple", val: "#a855f7" },
  { name: "pink", val: "#ec4899" },
  { name: "amber", val: "#f59e0b" },
];

const PAGE_BG = {
  "/": "from-teal-500/5 to-transparent",
  "/discover": "from-blue-500/5 to-transparent",
  "/library": "from-purple-500/5 to-transparent",
  "/profile": "from-orange-500/5 to-transparent",
};

/* ── Confetti ── */
function Confetti({ active }) {
  if (!active) return null;
  const colors = [
    "#14b8a6",
    "#f59e0b",
    "#ec4899",
    "#6366f1",
    "#22c55e",
    "#f97316",
  ];
  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl"
      style={{ zIndex: 99 }}
    >
      {Array.from({ length: 30 }).map((_, i) => {
        const tx = (Math.random() - 0.5) * 120;
        const ty = -(40 + Math.random() * 60);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: 6,
              height: 6,
              borderRadius: Math.random() > 0.5 ? "50%" : "2px",
              background: colors[i % colors.length],
              left: "50%",
              top: "50%",
              "--tx": tx + "px",
              "--ty": ty + "px",
              animation: `explode 0.8s ${Math.random() * 0.3}s ease forwards`,
            }}
          />
        );
      })}
    </div>
  );
}

/* ── Notification Popover ── */
function NotifPopover({ bookmarkCount, onClose }) {
  return (
    <div className="absolute left-full ml-2 top-0 w-56 bg-background border border-border rounded-2xl shadow-xl z-50 p-3 animate-fade-in-up">
      <p className="text-xs font-bold text-foreground mb-2">Recent Activity</p>
      {bookmarkCount > 0 ? (
        <p className="text-xs text-muted-foreground">
          You have {bookmarkCount} saved bookmark{bookmarkCount > 1 ? "s" : ""}{" "}
          in your library.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">No new notifications.</p>
      )}
      <button
        onClick={onClose}
        className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

function AppSidebar() {
  const path = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const { signOut } = useClerk();

  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [hovered, setHovered] = useState(null);
  const [showPro, setShowPro] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchVal, setSearchVal] = useState("");
  const [accent, setAccent] = useState("#14b8a6");
  const [time, setTime] = useState(new Date());
  const searchInputRef = useRef(null);
  const notifRef = useRef(null);

  // Feature 3: Live clock
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  // Feature 9: Accent color from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("darkMode") === "true";
    setDark(saved);
    document.documentElement.classList.toggle("dark", saved);
    const savedAccent = localStorage.getItem("accentColor");
    if (savedAccent) {
      setAccent(savedAccent);
      document.documentElement.style.setProperty(
        "--accent-custom",
        savedAccent,
      );
    }
    setMounted(true);
  }, []);

  // Feature 7: Bookmark count from Supabase
  useEffect(() => {
    if (!user) return;
    supabase
      .from("Bookmarks")
      .select("id", { count: "exact" })
      .eq("useremail", user?.primaryEmailAddress?.emailAddress)
      .then(({ count }) => setBookmarkCount(count || 0));
  }, [user]);

  // Feature 5: Keyboard shortcuts
  useEffect(() => {
    const fn = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
      MenuOptions.forEach((m) => {
        if ((e.metaKey || e.ctrlKey) && e.key === m.key) {
          e.preventDefault();
          router.push(m.path);
        }
      });
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  // Close notif on outside click
  useEffect(() => {
    const fn = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target))
        setShowNotif(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem("darkMode", next);
    document.documentElement.classList.toggle("dark", next);
  };

  const handleLogoClick = () => {
    setConfetti(true);
    setTimeout(() => setConfetti(false), 1200);
  };

  const handleAccent = (color) => {
    setAccent(color);
    localStorage.setItem("accentColor", color);
    document.documentElement.style.setProperty("--accent-custom", color);
  };

  const handleSearch = (e) => {
    if (e.key === "Enter" && searchVal.trim()) {
      setSearchOpen(false);
      setSearchVal("");
      router.push(`/?q=${encodeURIComponent(searchVal.trim())}`);
    }
    if (e.key === "Escape") {
      setSearchOpen(false);
      setSearchVal("");
    }
  };

  const greeting = () => {
    const h = time.getHours();
    const name = user?.firstName || "there";
    if (h < 12) return `Good morning, ${name}`;
    if (h < 17) return `Good afternoon, ${name}`;
    return `Good evening, ${name}`;
  };

  const pageBg = PAGE_BG[path] || PAGE_BG["/"];

  if (!mounted) return null;

  return (
    <>
      <Sidebar
        className={`border-r border-border/30 dark:border-white/5 backdrop-blur-xl transition-all duration-300 bg-gradient-to-b ${pageBg} bg-sidebar/80 dark:bg-sidebar/90`}
        style={{ width: collapsed ? 64 : undefined }}
      >
        {/* Header */}
        <SidebarHeader className="px-4 py-5 border-b border-border/20 dark:border-white/5">
          <div className="flex items-center gap-3">
            {/* Feature 1: Particle orbit + Feature 13: Confetti on click */}
            <div className="relative cursor-pointer" onClick={handleLogoClick}>
              <Confetti active={confetti} />
              <div
                className="relative p-2 rounded-xl shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${accent}, ${accent}cc)`,
                  boxShadow: `0 4px 15px ${accent}40`,
                }}
              >
                <Sparkles className="h-4 w-4 text-white relative z-10" />
                <div className="orbit-dot" style={{ animationDelay: "0s" }} />
                <div className="orbit-dot" style={{ animationDelay: "-1s" }} />
                <div className="orbit-dot" style={{ animationDelay: "-2s" }} />
              </div>
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 border-2 border-sidebar rounded-full animate-pulse" />
            </div>

            {!collapsed && (
              <div className="flex-1 min-w-0">
                <h1 className="font-bold text-sm text-foreground tracking-tight leading-none">
                  Perplexity
                </h1>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  AI Search Clone
                </p>
              </div>
            )}

            {/* Feature 6: Collapse toggle */}
            <button
              onClick={() => setCollapsed((p) => !p)}
              className="p-1 rounded-lg hover:bg-accent transition-all text-muted-foreground hover:text-foreground flex-shrink-0"
            >
              {collapsed ? (
                <ChevronRight className="w-3 h-3" />
              ) : (
                <ChevronLeft className="w-3 h-3" />
              )}
            </button>
          </div>

          {/* Feature 11: Search shortcut */}
          {!collapsed && (
            <button
              onClick={() => {
                setSearchOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 100);
              }}
              className="mt-3 w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-muted/40 hover:border-teal-300 transition-all text-xs text-muted-foreground"
            >
              <Search className="w-3 h-3" />
              <span className="flex-1 text-left">Search...</span>
              <span className="text-[10px] bg-background border border-border px-1.5 py-0.5 rounded font-mono">
                ⌘K
              </span>
            </button>
          )}
        </SidebarHeader>

        <SidebarContent className="px-2 py-3 flex flex-col gap-0.5">
          <SidebarGroup className="p-0">
            <SidebarMenu className="gap-0.5">
              {MenuOptions.map((menu, index) => {
                const isActive =
                  path === menu.path ||
                  (menu.path !== "/" && path.startsWith(menu.path));
                return (
                  <SidebarMenuItem
                    key={index}
                    className="opacity-0 animate-[fadeInUp_0.4s_ease_forwards]"
                    style={{
                      animationDelay: `${index * 0.08}s`,
                      animationFillMode: "forwards",
                    }}
                  >
                    <SidebarMenuButton asChild>
                      <a
                        href={menu.path}
                        onMouseEnter={() => setHovered(index)}
                        onMouseLeave={() => setHovered(null)}
                        className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative overflow-hidden
    ${
      isActive
        ? "border border-opacity-20"
        : "hover:bg-accent/80 border border-transparent"
    }`}
                        style={
                          isActive
                            ? {
                                background: `${accent}15`,
                                borderColor: `${accent}40`,
                              }
                            : undefined
                        }
                      >
                        {isActive && (
                          <span
                            className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full"
                            style={{ background: accent }}
                          />
                        )}
                        <span
                          className={`p-1.5 rounded-lg transition-all duration-200 flex-shrink-0
                          ${isActive ? `${menu.bg} ${menu.color}` : hovered === index ? `${menu.bg} ${menu.color}` : "text-muted-foreground"}`}
                        >
                          <menu.icon className="h-4 w-4" />
                        </span>
                        {!collapsed && (
                          <>
                            <span
                              className={`text-sm font-medium flex-1 ${isActive ? "text-teal-600 dark:text-teal-400" : "text-foreground/80"}`}
                            >
                              {menu.title}
                            </span>
                            {/* Feature 5: Shortcut badge */}
                            <span className="text-[9px] text-muted-foreground/50 font-mono bg-muted/50 px-1 py-0.5 rounded border border-border/30 opacity-0 group-hover:opacity-100 transition-opacity">
                              ⌘{menu.key}
                            </span>
                          </>
                        )}
                        {isActive && !collapsed && (
                          <span className="flex gap-0.5 ml-auto">
                            {[0, 100, 200].map((d) => (
                              <span
                                key={d}
                                className="w-1 h-1 rounded-full bg-teal-500 animate-bounce"
                                style={{ animationDelay: `${d}ms` }}
                              />
                            ))}
                          </span>
                        )}
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}

              {/* Dark mode toggle */}
              <SidebarMenuItem className="mt-1">
                <SidebarMenuButton onClick={toggleDark}>
                  <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-accent/80 border border-transparent transition-all duration-200 cursor-pointer group w-full">
                    <span
                      className={`p-1.5 rounded-lg transition-all duration-300 flex-shrink-0 ${dark ? "bg-amber-500/10 text-amber-500" : "bg-slate-500/10 text-slate-500"}`}
                    >
                      <div
                        className={`transition-transform duration-500 ${dark ? "rotate-0" : "rotate-180"}`}
                      >
                        {dark ? (
                          <Sun className="h-4 w-4" />
                        ) : (
                          <Moon className="h-4 w-4" />
                        )}
                      </div>
                    </span>
                    {!collapsed && (
                      <>
                        <span className="text-sm font-medium text-foreground/80 group-hover:text-foreground">
                          {dark ? "Light Mode" : "Dark Mode"}
                        </span>
                        <div className="ml-auto">
                          <div
                            className={`w-9 h-5 rounded-full transition-all duration-300 relative ${dark ? "bg-teal-500" : "bg-muted border border-border"}`}
                          >
                            <div
                              className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-300 ${dark ? "left-4" : "left-0.5"}`}
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Feature 8: Notification bell */}
              <SidebarMenuItem className="relative" ref={notifRef}>
                <SidebarMenuButton onClick={() => setShowNotif((p) => !p)}>
                  <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-accent/80 border border-transparent transition-all cursor-pointer w-full relative">
                    <span className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 flex-shrink-0 relative">
                      <Bell className="h-4 w-4" />
                      {bookmarkCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 text-white text-[8px] rounded-full flex items-center justify-center font-bold">
                          {bookmarkCount > 9 ? "9+" : bookmarkCount}
                        </span>
                      )}
                    </span>
                    {!collapsed && (
                      <span className="text-sm font-medium text-foreground/80">
                        Saved Answers
                      </span>
                    )}
                  </div>
                </SidebarMenuButton>
                {showNotif && (
                  <NotifPopover
                    bookmarkCount={bookmarkCount}
                    onClose={() => setShowNotif(false)}
                  />
                )}
              </SidebarMenuItem>

              {!user && (
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <a
                      href="/sign-in"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-accent/80 border border-transparent transition-all group"
                    >
                      <span className="p-1.5 rounded-lg text-muted-foreground group-hover:bg-accent group-hover:text-foreground transition-all">
                        <LogIn className="h-4 w-4" />
                      </span>
                      {!collapsed && (
                        <span className="text-sm font-medium text-foreground/80 group-hover:text-foreground">
                          Sign In
                        </span>
                      )}
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>

            {/* Auth button */}
            {!collapsed && (
              <div className="mt-3 px-1">
                {!user ? (
                  <SignUpButton mode="modal">
                    <Button className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white font-medium shadow-lg shadow-teal-500/20 transition-all hover:-translate-y-0.5 active:scale-95">
                      <Zap className="h-3.5 w-3.5 mr-1.5" /> Sign Up Free
                    </Button>
                  </SignUpButton>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full rounded-xl border-red-200/60 text-red-500 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/30 transition-all hover:-translate-y-0.5"
                    onClick={() => signOut({ redirectUrl: "/" })}
                  >
                    Logout
                  </Button>
                )}
              </div>
            )}
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="p-3 border-t border-border/20 dark:border-white/5">
          {/* Feature 9: Accent color picker */}
          {!collapsed && (
            <div className="mb-3 flex items-center gap-2 px-1">
              <span className="text-[10px] text-muted-foreground font-medium">
                Theme
              </span>
              <div className="flex gap-1.5 ml-1">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => handleAccent(c.val)}
                    className="w-4 h-4 rounded-full transition-all hover:scale-125 ring-offset-1"
                    style={{
                      background: c.val,
                      outline: accent === c.val ? `2px solid ${c.val}` : "none",
                      outlineOffset: 2,
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Pro banner */}
          {!collapsed && (
            <div className="mb-3 p-3 rounded-xl bg-gradient-to-br from-teal-500/10 via-teal-400/5 to-purple-500/5 border border-teal-500/15 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-teal-400/10 rounded-full -translate-y-8 translate-x-8 blur-xl" />
              <div className="flex items-center gap-2 mb-1.5 relative">
                <div className="p-1 bg-gradient-to-br from-teal-400 to-teal-600 rounded-md">
                  <Sparkles className="h-3 w-3 text-white" />
                </div>
                <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
                  Try Pro
                </span>
                <span className="ml-auto text-[9px] bg-gradient-to-r from-teal-500 to-teal-600 text-white px-1.5 py-0.5 rounded-full font-bold">
                  NEW
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground mb-2 leading-relaxed relative">
                Image upload, smarter AI & more copilot features
              </p>
              <Button
                size="sm"
                variant="outline"
                className="w-full h-7 text-xs rounded-lg border-teal-300/60 dark:border-teal-700/60 text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-all"
                onClick={() => setShowPro(true)}
              >
                Learn More →
              </Button>
            </div>
          )}

          {/* Feature 3: Greeting + clock */}
          {!collapsed && user && (
            <div className="px-2 mb-2">
              <p className="text-[10px] text-muted-foreground truncate">
                {greeting()}
              </p>
              <p className="text-[10px] text-muted-foreground font-mono">
                {time.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          )}

          {/* Feature 12: Avatar with SVG spin ring */}
          {user && (
            <div className="flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-accent/60 transition-colors cursor-pointer group">
              <div className="relative flex-shrink-0">
                {/* SVG rotating ring */}
                <svg
                  className="absolute inset-0 w-9 h-9 pointer-events-none"
                  style={{ animation: "spinRing 4s linear infinite" }}
                >
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="url(#ringGrad)"
                    strokeWidth="2"
                    strokeDasharray="30 70"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient
                      id="ringGrad"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="#14b8a6" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                </svg>
                <div
                  className="rounded-full ring-offset-1 ring-offset-sidebar"
                  style={{ margin: 3 }}
                >
                  <UserButton afterSignOutUrl="/" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 border-2 border-sidebar rounded-full shadow-sm" />
              </div>
              {!collapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {user?.fullName || "User"}
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {user?.primaryEmailAddress?.emailAddress}
                  </p>
                </div>
              )}
            </div>
          )}
        </SidebarFooter>
      </Sidebar>

      {/* Feature 11: Search modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-32 bg-black/40 backdrop-blur-sm"
          onClick={() => {
            setSearchOpen(false);
            setSearchVal("");
          }}
        >
          <div
            className="w-full max-w-lg mx-4 bg-background border border-border rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 p-4">
              <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <input
                ref={searchInputRef}
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                onKeyDown={handleSearch}
                placeholder="Search anything... (Enter to go)"
                className="flex-1 text-sm bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
              />
              <button
                onClick={() => {
                  setSearchOpen(false);
                  setSearchVal("");
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pro modal */}
      {showPro && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setShowPro(false)}
        >
          <div
            className="relative bg-background rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl border border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowPro(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-accent"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-teal-500 to-teal-600 shadow-lg">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-xl">Perplexity Pro</h2>
                <p className="text-xs text-muted-foreground">
                  Unlock the full experience
                </p>
              </div>
            </div>
            <div className="space-y-3 mb-6">
              {[
                "🖼️ Image & PDF analysis",
                "🤖 Access to GPT OSS 120B model",
                "🌐 Academic deep search",
                "🎭 All answer moods",
                "📊 Search analytics",
                "⚡ Priority speed",
                "🔖 Unlimited bookmarks",
                "📧 AI email summaries",
              ].map((f, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <span className="text-green-500">✓</span>
                  {f}
                </div>
              ))}
            </div>
            <div className="p-4 rounded-2xl bg-gradient-to-br from-teal-500/10 to-purple-500/10 border border-teal-200 dark:border-teal-800 mb-4 text-center">
              <p className="text-2xl font-bold text-foreground">
                $9.99
                <span className="text-sm font-normal text-muted-foreground">
                  /month
                </span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Cancel anytime
              </p>
            </div>
            <button className="w-full py-3 rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 text-white font-semibold hover:from-teal-600 hover:to-teal-700 transition-all hover:-translate-y-0.5 shadow-lg shadow-teal-500/30">
              Upgrade to Pro ✨
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default AppSidebar;

"use client";
import { UserButton } from "@clerk/nextjs";
import { Clock, Send, Link, Check, ChevronLeft } from "lucide-react";
import moment from "moment";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";

function Header({ searchInputRecord }) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [timeAgo, setTimeAgo] = useState("");
  const [ripple, setRipple] = useState(null);
  const shareRef = useRef(null);
  const router = useRouter();

  /* Feature 3 + 9: scroll shrink + progress bar */
  useEffect(() => {
    const fn = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setScrolled(window.scrollY > 20);
      setProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
    };
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  /* Feature 8: live time counter */
  useEffect(() => {
    if (!searchInputRecord?.created_at) return;
    const update = () =>
      setTimeAgo(moment(searchInputRecord.created_at).fromNow());
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, [searchInputRecord?.created_at]);

  /* Feature 6: copy with morph */
  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  /* Feature 7: share with ripple */
  const handleShare = async (e) => {
    const rect = shareRef.current?.getBoundingClientRect();
    if (rect) setRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    setTimeout(() => setRipple(null), 600);
    if (navigator.share) {
      try {
        await navigator.share({
          title: searchInputRecord?.searchInput || "Search Result",
          url: window.location.href,
        });
      } catch {}
    } else {
      navigator.clipboard.writeText(window.location.href);
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    }
  };

  return (
    <>
      <style>{`
        @keyframes borderSpin {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes gradTitle {
          0%,100% { background-position: 0% 50%; }
          50%      { background-position: 100% 50%; }
        }
        @keyframes ping2 {
          0%   { transform: scale(1); opacity: 1; }
          100% { transform: scale(2.5); opacity: 0; }
        }
        @keyframes shareGlow {
          0%   { box-shadow: 0 0 0 0 rgba(20,184,166,0.6); }
          70%  { box-shadow: 0 0 0 10px rgba(20,184,166,0); }
          100% { box-shadow: 0 0 0 0 rgba(20,184,166,0); }
        }
        @keyframes rippleOut {
          0%   { transform: scale(0); opacity: 0.5; }
          100% { transform: scale(4); opacity: 0; }
        }
        @keyframes fadeSlide {
          from { opacity:0; transform:translateY(-4px); }
          to   { opacity:1; transform:translateY(0); }
        }
        @keyframes trailGlow {
          0%,100% { opacity:0.4; }
          50%     { opacity:1; }
        }
        .nav-grad-border::after {
          content:'';
          position:absolute;
          bottom:0; left:0; right:0;
          height:2px;
          background: linear-gradient(90deg,#14b8a6,#6366f1,#ec4899,#14b8a6);
          background-size: 300% 100%;
          animation: borderSpin 4s ease infinite;
        }
        .title-grad {
          background: linear-gradient(90deg,#14b8a6,#6366f1,#a855f7,#14b8a6);
          background-size: 300% 100%;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: gradTitle 5s ease infinite;
        }
        .share-glow { animation: shareGlow 0.6s ease forwards; }
        .copy-morph { transition: all 0.3s cubic-bezier(0.34,1.56,0.64,1); }
        .back-btn:hover svg { transform: translateX(-3px); }
        .back-btn svg { transition: transform 0.2s ease; }
        .avatar-trail::after {
          content:'';
          position:absolute;
          inset:-3px;
          border-radius:50%;
          background: conic-gradient(#14b8a6, #6366f1, #ec4899, #14b8a6);
          z-index:-1;
          opacity:0;
          transition: opacity 0.3s;
          animation: trailGlow 2s ease infinite;
        }
        .avatar-trail:hover::after { opacity:1; }
        .nav-fade-in { animation: fadeSlide 0.4s ease forwards; }
      `}</style>

      <div
        className={`nav-grad-border nav-fade-in fixed top-0 left-0 right-0 z-30 relative
          flex justify-between items-center border-b border-border/40
          transition-all duration-300 ease-in-out
          ${
            scrolled
              ? "py-2 px-4 shadow-lg shadow-black/10 bg-background/95 backdrop-blur-xl"
              : "py-3 px-4 bg-background/80 backdrop-blur-md"
          }`}
        style={{ left: 0 }}
      >
        {/* LEFT: back + avatar + time */}
        <div className="flex gap-3 items-center">
          {/* Feature 10: back button with hover slide */}
          <button
            onClick={() => router.back()}
            className="back-btn flex items-center gap-1 text-xs text-muted-foreground hover:text-teal-600 dark:hover:text-teal-400 transition-colors px-2 py-1.5 rounded-lg hover:bg-teal-50 dark:hover:bg-teal-950/30"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>

          {/* Feature 10: avatar with trail glow */}
          <div className="avatar-trail relative">
            <UserButton />
          </div>

          {/* Feature 5: live dot + Feature 8: live time */}
          <div className="flex gap-1.5 items-center">
            <div className="relative flex items-center justify-center w-2 h-2">
              <span
                className="absolute inline-flex w-full h-full rounded-full bg-teal-400 opacity-75"
                style={{ animation: "ping2 1.5s ease-out infinite" }}
              />
              <span className="relative w-2 h-2 rounded-full bg-teal-500" />
            </div>
            <Clock
              className={`text-muted-foreground transition-all duration-300 ${scrolled ? "h-3 w-3" : "h-4 w-4"}`}
            />
            <span
              className={`text-muted-foreground transition-all duration-300 ${scrolled ? "text-xs" : "text-sm"}`}
            >
              {timeAgo || "just now"}
            </span>
          </div>
        </div>

        {/* CENTER: Feature 4 animated gradient title */}
        <h2
          className={`title-grad line-clamp-1 max-w-xs md:max-w-md font-semibold transition-all duration-300 hidden md:block
          ${scrolled ? "text-xs" : "text-sm"}`}
        >
          {searchInputRecord?.searchInput || "Loading..."}
        </h2>

        {/* RIGHT: buttons */}
        <div className="flex gap-2 items-center">
          {/* Feature 6: copy morphing button */}
          <button
            onClick={handleCopyLink}
            className={`copy-morph flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl border transition-all duration-200 font-medium
              ${
                copied
                  ? "bg-teal-500 text-white border-teal-500 scale-95"
                  : "border-border bg-background hover:border-teal-300 hover:text-teal-600 dark:hover:border-teal-700 dark:hover:text-teal-400 hover:scale-105"
              }`}
          >
            {copied ? (
              <Check
                className="h-3.5 w-3.5 text-white"
                style={{ animation: "fadeSlide 0.3s ease" }}
              />
            ) : (
              <Link className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {copied ? "Copied!" : "Copy Link"}
            </span>
          </button>

          {/* Feature 7: share with ripple */}
          <button
            ref={shareRef}
            onClick={handleShare}
            className={`relative overflow-hidden flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl font-medium text-white transition-all duration-200
              bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700
              hover:scale-105 active:scale-95 shadow-md shadow-teal-500/20`}
            style={shared ? { animation: "shareGlow 0.6s ease forwards" } : {}}
          >
            {ripple && (
              <span
                className="absolute rounded-full bg-white/40 pointer-events-none"
                style={{
                  width: 20,
                  height: 20,
                  left: ripple.x - 10,
                  top: ripple.y - 10,
                  animation: "rippleOut 0.6s ease forwards",
                }}
              />
            )}
            {shared ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {shared ? "Shared!" : "Share"}
            </span>
          </button>
        </div>

        {/* Feature 9: reading progress bar */}
        <div
          className="absolute bottom-0 left-0 h-0.5 rounded-full transition-all duration-100"
          style={{
            width: `${progress}%`,
            background:
              progress >= 99
                ? "linear-gradient(90deg,#14b8a6,#22c55e)"
                : "linear-gradient(90deg,#14b8a6,#6366f1)",
            boxShadow: progress >= 99 ? "0 0 8px #22c55e" : "none",
          }}
        />
      </div>

      {/* Spacer so content doesn't hide under fixed navbar */}
      <div className="h-14" />
    </>
  );
}

export default Header;

/**
 * Layout — constant top navigation, page body, and footer.
 *
 * Designed with a clean, spacious healthcare UI:
 * - Uncluttered, modern floating top navigation bar with blur backdrop
 * - Primary navigation with authentication guards for key features (Find Blood, Consult Doctor)
 * - Settings option strictly hidden until the citizen is logged in
 * - Quick action buttons smoothly present on scroll
 * - Hooked mobile hamburger menu that floats with the navigation bar
 * - Integrated Login Prompt Modal for mobile login
 */

import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import {
  Droplet,
  FileText,
  Home,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  Phone,
  Settings,
  Shield,
  ShieldCheck,
  Stethoscope,
  Sun,
  User,
  X,
} from "lucide-react";

import { useAppShell } from "@/state/app-shell.tsx";
import { useAuth } from "@/state/auth-context.tsx";
import { assetUrl } from "@/lib/assets.ts";
import type { ComponentType } from "react";

// Re-export useAuth and context for backwards compatibility
export { useAuth } from "@/state/auth-context.tsx";

/** Resolved theme (light|dark) as actually applied to <html data-theme>. */
function useResolvedDark(): boolean {
  const [isDark, setIsDark] = useState(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.getAttribute("data-theme") === "dark";
  });

  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setIsDark(el.getAttribute("data-theme") === "dark");
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(el, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  return isDark;
}

type NavItem = {
  to: string;
  key: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean | "true" | "false" }>;
  requiresAuth?: boolean;
};


/** Bilingual wordmark with medilink logo. */
function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${className}`}>
      <img
        src={assetUrl("symbol.png")}
        alt="medilink"
        className="h-8 w-8 object-contain shrink-0 rounded-lg shadow-2xs"
        width={32}
        height={32}
      />
      <span className="inline-flex items-baseline gap-1.5">
        <span className="font-display text-[1.125rem] font-800 tracking-tight text-ink leading-none">
          medilink
        </span>
        <span
          lang="bn"
          className="font-display text-[1.125rem] font-800 tracking-tight text-brand leading-none hidden sm:inline"
        >
          মেডিলিঙ্ক
        </span>
      </span>
    </span>
  );
}

function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useAppShell();
  return (
    <div
      role="radiogroup"
      aria-label={t("lang.toggle")}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          setLang("bn");
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          setLang("en");
        }
      }}
      className={`relative inline-flex items-center rounded-full border border-line bg-surface p-1 shadow-2xs select-none shrink-0 ${className}`}
    >
      {/* Sliding thumb pill */}
      <span
        aria-hidden="true"
        className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-brand text-white shadow-xs transition-transform duration-300 ease-out pointer-events-none ${
          lang === "en" ? "translate-x-full" : "translate-x-0"
        }`}
      />

      {/* Bangla option */}
      <button
        type="button"
        role="radio"
        aria-checked={lang === "bn"}
        tabIndex={lang === "bn" ? 0 : -1}
        onClick={() => setLang("bn")}
        title="বাংলা"
        aria-label="বাংলা"
        className={`relative z-10 flex h-7 w-9 sm:w-10 items-center justify-center rounded-full text-xs font-bold transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
          lang === "bn" ? "text-white" : "text-muted hover:text-ink"
        }`}
      >
        বাং
      </button>

      {/* English option */}
      <button
        type="button"
        role="radio"
        aria-checked={lang === "en"}
        tabIndex={lang === "en" ? 0 : -1}
        onClick={() => setLang("en")}
        title="English"
        aria-label="English"
        className={`relative z-10 flex h-7 w-9 sm:w-10 items-center justify-center rounded-full text-xs font-bold transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
          lang === "en" ? "text-white" : "text-muted hover:text-ink"
        }`}
      >
        EN
      </button>
    </div>
  );
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { setTheme, toggleTheme, lang } = useAppShell();
  const isDark = useResolvedDark();

  const handleToggle = () => {
    if (typeof toggleTheme === "function") {
      toggleTheme();
    } else {
      setTheme(isDark ? "light" : "dark");
    }
  };

  const label = isDark
    ? lang === "bn"
      ? "লাইট মোড চালু করুন"
      : "Switch to light mode"
    : lang === "bn"
    ? "ডার্ক মোড চালু করুন"
    : "Switch to dark mode";

  const title = isDark
    ? lang === "bn"
      ? "লাইট মোড"
      : "Light mode"
    : lang === "bn"
    ? "ডার্ক মোড"
    : "Dark mode";

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink hover:border-line-strong hover:bg-elevated transition-colors cursor-pointer shrink-0 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 overflow-hidden ${className}`}
      aria-label={label}
      title={title}
    >
      <span className="relative flex h-4 w-4 items-center justify-center pointer-events-none">
        {/* Sun icon for light mode */}
        <Sun
          className={`h-4 w-4 text-amber-500 absolute transition-all duration-300 ease-out transform ${
            !isDark
              ? "rotate-0 scale-100 opacity-100"
              : "-rotate-90 scale-0 opacity-0"
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
        {/* Moon icon for dark mode */}
        <Moon
          className={`h-4 w-4 text-brand dark:text-sky-300 absolute transition-all duration-300 ease-out transform ${
            isDark
              ? "rotate-0 scale-100 opacity-100"
              : "rotate-90 scale-0 opacity-0"
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
      </span>
    </button>
  );
}

/** Login Prompt Modal triggered when an unauthenticated citizen attempts an action */
function LoginPromptModal() {
  const { t, lang } = useAppShell();
  const { loginModalOpen, closeLoginModal, redirectAfterLogin } = useAuth();
  const navigate = useNavigate();

  if (!loginModalOpen) return null;

  const targetPath = redirectAfterLogin || "/donors";

  const handlePhoneLogin = () => {
    closeLoginModal();
    navigate(`/login?next=${encodeURIComponent(targetPath)}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-sm animate-fade-in"
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-line bg-surface p-6 sm:p-8 shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeLoginModal}
          className="absolute right-5 top-5 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-elevated hover:text-ink transition-colors cursor-pointer"
          aria-label={t("nav.close")}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand shadow-xs">
            <ShieldCheck className="h-7 w-7" strokeWidth={2} />
          </div>

          <h2 id="login-modal-title" className="mt-4 text-2xl font-extrabold text-ink">
            {lang === "bn" ? "লগ ইন প্রয়োজন" : "Login Required"}
          </h2>

          <p className="mt-2 text-sm text-muted leading-relaxed">
            {lang === "bn"
              ? "রক্তদাতা অনুসন্ধান বা স্বাস্থ্য সেবা ব্যবহারের জন্য অনুগ্রহ করে আপনার অ্যাকাউন্টে লগ ইন করুন।"
              : "Please log in to your account to search blood donors or consult with verified doctors."}
          </p>

          <div className="mt-6 w-full space-y-3">
            {/* Mobile-number login — provisions a real database account */}
            <button
              type="button"
              onClick={handlePhoneLogin}
              className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white shadow-md hover:bg-brand-deep hover:shadow-lg transition-all cursor-pointer active:scale-98"
            >
              <Phone className="h-4 w-4" />
              <span>
                {lang === "bn" ? "মোবাইল নম্বর দিয়ে লগ ইন" : "Log in with Mobile Number"}
              </span>
            </button>
          </div>

          <p className="mt-4 text-xs text-subtle">
            {lang === "bn"
              ? "অ্যাকাউন্ট নেই? "
              : "Don't have an account? "}
            <Link
              to="/register"
              onClick={closeLoginModal}
              className="font-bold text-brand hover:underline"
            >
              {lang === "bn" ? "নতুন নিবন্ধন করুন" : "Register here"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, lang } = useAppShell();
  const { isLoggedIn, user, logout, requireAuth } = useAuth();
  const { pathname } = useLocation();
  const isDark = useResolvedDark();
  const logoSrc = isDark ? "/logo-dark.png?v=2" : "/logo-light.png?v=2";

  const topBarRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNavActions, setShowNavActions] = useState(false);
  const [topBarHeight, setTopBarHeight] = useState(0);
  const [menuOffsetBottom, setMenuOffsetBottom] = useState(0);
  const [isScrolled, setIsScrolled] = useState(() =>
    typeof window !== "undefined" ? window.scrollY > 140 : false
  );
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" && typeof navigator.onLine === "boolean"
      ? navigator.onLine
      : true
  );

  // Offline / online status listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Measure fixed floating top stack so the document spacer prevents content overlap
  // and the hooked mobile menu always fits within the visible viewport.
  useEffect(() => {
    const el = topBarRef.current;
    if (!el) return;
    const syncTopBarMetrics = () => {
      const rect = el.getBoundingClientRect();
      setTopBarHeight(rect.height);
      const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? rect.bottom;
      setMenuOffsetBottom(headerBottom);
    };
    syncTopBarMetrics();
    window.addEventListener("resize", syncTopBarMetrics, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncTopBarMetrics) : null;
    ro?.observe(el);
    return () => {
      window.removeEventListener("resize", syncTopBarMetrics);
      ro?.disconnect();
    };
  }, [isOnline, mobileOpen]);

  // Scroll listener for floating header state (threshold: 140px)
  useEffect(() => {
    const handleScroll = () => {
      const scrolledPastTop = window.scrollY > 140;
      setIsScrolled(scrolledPastTop);
      if (pathnameRef.current === "/") {
        const cardsEl = document.getElementById("home-action-cards");
        if (!cardsEl) {
          setShowNavActions(false);
        } else {
          const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 72;
          setShowNavActions(cardsEl.getBoundingClientRect().bottom <= headerBottom);
        }
      } else {
        setShowNavActions(scrolledPastTop);
      }
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    const ro =
      typeof ResizeObserver !== "undefined" && mainRef.current
        ? new ResizeObserver(handleScroll)
        : null;
    if (ro && mainRef.current) ro.observe(mainRef.current);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      ro?.disconnect();
    };
  }, []);

  // Close mobile drawer on navigation
  useEffect(() => {
    setMobileOpen(false);
    const scrolledPastTop = window.scrollY > 140;
    setIsScrolled(scrolledPastTop);
    if (pathname === "/") {
      const cardsEl = document.getElementById("home-action-cards");
      const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 72;
      setShowNavActions(cardsEl ? cardsEl.getBoundingClientRect().bottom <= headerBottom : false);
    } else {
      setShowNavActions(scrolledPastTop);
    }
  }, [pathname]);

  // Hooked mobile menu lifecycle: Escape or outside tap closes without locking page
  // scroll so the menu stays visibly attached while scrolling; clears on desktop resize.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onDocClick = (e: MouseEvent) => {
      const target = e.target;
      if (target instanceof Node && !headerRef.current?.contains(target)) {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onDocClick, true);
    const mq = window.matchMedia("(min-width: 768px)");
    const onCross = (ev: MediaQueryListEvent) => {
      if (ev.matches) setMobileOpen(false);
    };
    mq.addEventListener("change", onCross);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onDocClick, true);
      mq.removeEventListener("change", onCross);
    };
  }, [mobileOpen]);

  const handleNavClick = (item: NavItem, e: React.MouseEvent) => {
    if (item.requiresAuth && !isLoggedIn) {
      e.preventDefault();
      requireAuth(item.to);
    }
  };

  // Brand rule: the navbar carries no wordmark at the top. The full
  // logo.png lives in the main screen (Home hero); once scrolled, the same
  // logo.png appears in the navbar.

  const isItemActive = (to: string) => {
    if (to === "/") return pathname === "/";
    if (to === "/articles") {
      return (
        pathname === "/articles" ||
        (pathname.startsWith("/articles/") && !pathname.startsWith("/articles/new"))
      );
    }
    return pathname.startsWith(to);
  };

  // Primary navigation links shown when unscrolled at top (scrollY <= 140)
  // Settings strictly hidden until logged in!
  const primaryNavItems: NavItem[] = [
    { to: "/", key: "nav.home", icon: Home },
    { to: "/articles", key: "nav.articles", icon: Newspaper },
    ...(user?.role === "admin"
      ? [{ to: "/admin", key: "nav.admin", icon: Shield, requiresAuth: true }]
      : []),
    ...(user?.role === "doctor"
      ? [{ to: "/articles/new", key: "nav.doctorPortal", icon: FileText, requiresAuth: true }]
      : []),
    ...(isLoggedIn
      ? [{ to: "/settings", key: "nav.settings", icon: Settings, requiresAuth: true }]
      : []),
  ];

  // Full navigation links for mobile drawer
  // Settings strictly hidden until logged in!
  const mobileNavItems: NavItem[] = [
    { to: "/", key: "nav.home", icon: Home },
    { to: "/donors", key: "nav.donors", icon: Droplet, requiresAuth: true },
    { to: "/doctors", key: "nav.consultations", icon: Stethoscope, requiresAuth: true },
    { to: "/articles", key: "nav.articles", icon: Newspaper },
    ...(user?.role === "admin"
      ? [{ to: "/admin", key: "nav.admin", icon: Shield, requiresAuth: true }]
      : []),
    ...(user?.role === "doctor"
      ? [{ to: "/articles/new", key: "nav.doctorPortal", icon: FileText, requiresAuth: true }]
      : []),
    ...(isLoggedIn
      ? [{ to: "/settings", key: "nav.settings", icon: Settings, requiresAuth: true }]
      : []),
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-bg text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-100 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink focus:shadow-lg"
      >
        {t("nav.skipToContent")}
      </a>

      {/* Login Prompt Modal */}
      <LoginPromptModal />

      {/* Fixed floating navigation stack — always follows scroll on mobile & desktop */}
      <div ref={topBarRef} className="fixed top-0 inset-x-0 z-50 pointer-events-none">
        {/* Offline Status Banner */}
        {!isOnline && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto bg-amber-500 text-amber-950 dark:bg-amber-600 dark:text-amber-50 px-4 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 text-center text-xs sm:text-sm font-semibold shadow-xs flex items-center justify-center gap-2 border-b border-amber-600/20"
          >
            <span>
              {lang === "bn"
                ? "⚠️ আপনি অফলাইনে আছেন। সংরক্ষিত তথ্য প্রদর্শিত হচ্ছে।"
                : "⚠️ You are offline. Showing cached information."}
            </span>
          </div>
        )}

        {/* Modern, clean floating top navigation bar */}
        <header
          ref={headerRef}
          className={`pointer-events-auto relative mx-3 md:mx-0 ${
            isOnline
              ? "mt-[max(0.5rem,env(safe-area-inset-top))] md:mt-0"
              : "mt-2 md:mt-0"
          }`}
        >
          <div
            className={`transition-shadow duration-200 rounded-2xl border border-line bg-surface/90 backdrop-blur-xl md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:bg-surface/95 md:backdrop-blur-md ${
              isOnline ? "md:pt-[env(safe-area-inset-top)]" : ""
            } ${
              isScrolled
                ? "shadow-xl dark:shadow-black/50 md:shadow-xs"
                : "shadow-lg dark:shadow-black/40 md:shadow-none"
            }`}
          >
            <nav aria-label="Primary" className="mx-auto max-w-7xl px-3 md:px-6">
              <div className="flex items-center justify-between h-14 md:h-[4.5rem] gap-2 md:gap-4">
                {/* Logo: logo.png in the navbar only when scrolled; the main
                    screen carries the brand at the top */}
                {isScrolled ? (
                  <Link
                    to="/"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center shrink-0 min-w-max"
                    aria-label={t("app.name")}
                  >
                    <img
                      src={logoSrc}
                      alt="medilink"
                      className="h-8 md:h-10 w-auto object-contain shrink-0"
                    />
                  </Link>
                ) : (
                  <span className="shrink-0 w-8 md:w-10" aria-hidden="true" />
                )}


            {/* Clipped + inner scroll so appended pills can never overlap the right controls. */}
            {/* Primary nav group — stays left-aligned next to the brand logo on scroll */}
            <div className="flex-1 hidden md:flex items-center justify-start min-w-0 overflow-hidden">
              <nav aria-label="Desktop Primary" className="flex items-center gap-1 min-w-0 max-w-full overflow-x-auto no-scrollbar">
                <ul className="flex items-center gap-1">
                  {primaryNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = isItemActive(item.to);
                    return (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          onClick={(e) => handleNavClick(item, e)}
                          className={`flex items-center gap-2 rounded-full px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? "text-white bg-brand shadow-xs"
                              : "text-muted hover:text-ink hover:bg-elevated"
                          }`}
                        >
                          <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                          {t(item.key)}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
                {showNavActions && (
                  <>
                    <span aria-hidden="true" className="mx-2 h-5 w-px bg-line shrink-0 hidden lg:block" />
                    <div className="hidden lg:flex items-center gap-2 sm:gap-3 shrink-0 animate-fade-in">
                      <button
                        type="button"
                        onClick={() => requireAuth("/donors")}
                        className="inline-flex min-h-[44px] items-center gap-1.5 sm:gap-2 rounded-full bg-[#4c061d] text-white px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-bold shadow-xs hover:bg-[#380715] hover:shadow-md transition-all duration-200 cursor-pointer whitespace-nowrap active:scale-95"
                        aria-label={t("nav.donors")}
                      >
                        <Droplet className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 fill-current" strokeWidth={1.8} aria-hidden="true" />
                        <span className="hidden sm:inline">{t("nav.donors")}</span>
                        <span className="sm:hidden">{lang === "bn" ? "রক্তদাতা" : "Donor"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => requireAuth("/doctors?guide=open")}
                        className="inline-flex min-h-[44px] items-center gap-1.5 sm:gap-2 rounded-full bg-[#006d6f] text-white px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-bold shadow-xs hover:bg-[#005759] hover:shadow-md transition-all duration-200 cursor-pointer whitespace-nowrap active:scale-95"
                        aria-label={t("nav.consultations")}
                      >
                        <Stethoscope className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span className="hidden sm:inline">{t("nav.consultations")}</span>
                        <span className="sm:hidden">{lang === "bn" ? "ডাক্তার" : "Doctor"}</span>
                      </button>
                    </div>
                  </>
                )}
              </nav>
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <ThemeToggle />
              <LanguageToggle className="hidden sm:inline-flex" />

              {/* Emergency Hotline 16263 (Shasthyo Batayon) */}
              <a
                href="tel:16263"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-blood text-white px-3.5 py-2 text-xs sm:text-sm font-bold hover:bg-blood-deep transition-colors shadow-xs"
              >
                <Phone className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span className="tnum">16263</span>
              </a>

              {/* Auth Controls */}
              {isLoggedIn ? (
                <div className="hidden sm:flex items-center gap-1.5">
                  {user?.role === "admin" && (
                    <Link
                      to="/admin"
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-3 py-1.5 text-xs font-bold hover:bg-amber-500/20 transition-colors shadow-2xs whitespace-nowrap"
                      title={lang === "bn" ? "অ্যাডমিন প্যানেল" : "Admin Panel"}
                    >
                      <Shield className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      <span className="hidden md:inline">{lang === "bn" ? "অ্যাডমিন প্যানেল" : "Admin Panel"}</span>
                      <span className="md:hidden">{lang === "bn" ? "অ্যাডমিন" : "Admin"}</span>
                    </Link>
                  )}
                  {user?.role === "doctor" && (
                    <Link
                      to="/articles/new"
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 px-3 py-1.5 text-xs font-bold hover:bg-emerald-500/20 transition-colors shadow-2xs whitespace-nowrap"
                      title={user?.name || (lang === "bn" ? "ডাক্তার পোর্টাল" : "Dr. Portal")}
                    >
                      <Stethoscope className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span className="hidden lg:inline truncate max-w-[130px]">
                        {user?.name ? (user.name.split("(")[0]?.trim() || user.name) : (lang === "bn" ? "ডাক্তার পোর্টাল" : "Dr. Portal")}
                      </span>
                      <span className="lg:hidden">
                        {lang === "bn" ? "ডাঃ পোর্টাল" : "Dr. Portal"}
                      </span>
                    </Link>
                  )}
                  <Link
                    to="/settings"
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink hover:bg-elevated transition-colors"
                  >
                    <User className="h-3.5 w-3.5 text-brand" />
                    <span>{t("nav.settings")}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-2 text-xs text-muted hover:text-blood hover:bg-blood-soft transition-colors cursor-pointer"
                    title={lang === "bn" ? "লগ আউট" : "Log out"}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs sm:text-sm font-bold text-ink hover:border-brand/40 hover:bg-brand-soft/40 transition-colors"
                  >
                    {t("auth.login")}
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand text-white px-4 py-2 text-xs sm:text-sm font-bold hover:bg-brand-deep transition-colors shadow-xs"
                  >
                    {t("auth.register")}
                  </Link>
                </div>
              )}

              {/* Mobile hamburger menu — 44px target for Android/iOS */}
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMobileOpen((open) => !open)}
                className="md:hidden inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-surface text-ink cursor-pointer hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                aria-expanded={mobileOpen}
                aria-controls="mobile-menu"
                aria-haspopup="true"
                aria-label={mobileOpen ? t("nav.close") : t("nav.menu")}
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </nav>
        </div>

        {/* Hooked mobile hamburger view menu — anchored directly below the floating nav bar */}
        {mobileOpen && (
          <div
            id="mobile-menu"
            role="dialog"
            aria-label={lang === "bn" ? "মেনু" : "Menu"}
            style={
              menuOffsetBottom > 0
                ? { maxHeight: `calc(100dvh - ${Math.ceil(menuOffsetBottom + 16)}px)` }
                : undefined
            }
            className="md:hidden absolute left-0 right-0 top-full mt-2 rounded-2xl border border-line bg-surface/95 backdrop-blur-xl p-4 shadow-2xl dark:shadow-black/50 max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain pb-[max(1rem,env(safe-area-inset-bottom))] animate-fade-in"
          >
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-line px-1">
              <img
                src={logoSrc}
                alt="medilink"
                className="h-8 w-auto object-contain shrink-0"
              />
              <span className="text-[11px] font-semibold text-muted">
                {lang === "bn" ? "মেনু" : "Menu"}
              </span>
            </div>
            <ul className="flex flex-col gap-1.5">
              {mobileNavItems.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item.to);
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={(e) => {
                        handleNavClick(item, e);
                        setMobileOpen(false);
                      }}
                      className={`flex items-center gap-3 rounded-xl px-4 py-2.5 min-h-[44px] text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
                        active
                          ? "text-white bg-brand shadow-xs"
                          : "text-muted hover:text-ink hover:bg-elevated"
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                      <span>{t(item.key)}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 pt-3 border-t border-line flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-elevated/40">
                <span className="text-xs font-bold text-muted">
                  {lang === "bn" ? "থিম ও ভাষা" : "Theme & Language"}
                </span>
                <div className="flex items-center gap-2">
                  <ThemeToggle />
                  <LanguageToggle />
                </div>
              </div>

              {isLoggedIn ? (
                <>
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-elevated/60 text-xs">
                    <div className="flex items-center gap-2 truncate">
                      <User className="h-4 w-4 text-brand shrink-0" />
                      <span className="font-bold text-ink truncate">
                        {user?.name ? (user.name.split("(")[0]?.trim() || user.name) : (user?.phone || (lang === "bn" ? "ব্যবহারকারী" : "User"))}
                      </span>
                    </div>
                    {user?.role === "admin" && (
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold text-[10px]">
                        {lang === "bn" ? "অ্যাডমিন" : "Admin"}
                      </span>
                    )}
                    {user?.role === "doctor" && (
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                        {lang === "bn" ? "ডাক্তার" : "Doctor"}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="flex items-center justify-center gap-2 rounded-xl border border-line bg-surface min-h-[44px] py-2.5 text-sm font-bold text-blood hover:bg-blood-soft transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{lang === "bn" ? "লগ আউট" : "Log out"}</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center rounded-xl border border-line bg-surface min-h-[44px] py-2.5 text-sm font-bold text-ink hover:bg-elevated text-center"
                  >
                    {t("auth.login")}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center rounded-xl bg-brand text-white min-h-[44px] py-2.5 text-sm font-bold hover:bg-brand-deep text-center shadow-xs"
                  >
                    {t("auth.register")}
                  </Link>
                </div>
              )}

              <a
                href="tel:16263"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-blood text-white min-h-[44px] py-2.5 text-sm font-bold hover:bg-blood-deep transition-colors shadow-xs"
              >
                <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>{lang === "bn" ? "স্বাস্থ্য বাতায়ন (১৬২৬৩)" : "Shasthyo Batayon (16263)"}</span>
              </a>
            </div>
          </div>
        )}
      </header>
    </div>

      {/* Flow spacer preserving document offset beneath the fixed floating navigation bar */}
      <div
        aria-hidden="true"
        className="shrink-0 h-[4.125rem] md:h-[4.5rem]"
        style={topBarHeight > 0 ? { height: `${topBarHeight}px` } : undefined}
      />

      {/* Main Content Area - Full width, clean, uncluttered layout */}
      <main id="main" ref={mainRef} className="flex-1 w-full min-w-0">
        {children}
      </main>

      <Footer />
    </div>
  );
}

function Footer() {
  const { t, lang } = useAppShell();
  const isBn = lang === "bn";

  return (
    <footer
      role="contentinfo"
      aria-label={isBn ? "মেডিলিঙ্ক ফুটার এবং প্রাতিষ্ঠানিক তথ্য" : "medilink site footer and information"}
      className="mt-20 border-t border-line bg-surface"
    >
      {/* Government Digital Health Initiative Banner */}
      <div className="border-b border-line/60 bg-brand/5 dark:bg-brand/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-ink">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white shadow-2xs">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="font-bold">
              {isBn
                ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকারের ডিজিটাল স্বাস্থ্য উদ্যোগ"
                : "Government Digital Health Initiative of Bangladesh"}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 border border-line font-semibold text-ink shadow-2xs">
              <Droplet className="h-3.5 w-3.5 text-blood" aria-hidden="true" />
              {isBn ? "৬৪ জেলায় জরুরি রক্ত ম্যাচিং" : "64 Districts Blood Matching"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 border border-line font-semibold text-ink shadow-2xs">
              <Stethoscope className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              {isBn ? "১০০% ফ্রি ডাক্তার টেলিমেডিসিন" : "100% Free Doctor Telemedicine"}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8">
          {/* Brand & Mission Column */}
          <div className="lg:col-span-2">
            <div className="flex items-center">
              <Wordmark />
            </div>
            <p className="mt-4 text-sm text-muted leading-relaxed max-w-md">
              {isBn
                ? "মেডিলিঙ্ক (medilink) গণপ্রজাতন্ত্রী বাংলাদেশ সরকারের একটি ডিজিটাল স্বাস্থ্য উদ্যোগ। দেশের ৬৪টি জেলায় জরুরি রক্তের তাৎক্ষণিক ম্যাচিং, সম্পূর্ণ বিনামূল্যে বিশেষজ্ঞ ডাক্তারের টেলিমেডিসিন পরামর্শ এবং নির্ভরযোগ্য জাতীয় স্বাস্থ্য নির্দেশিকা পৌঁছে দিতে তৈরি এক সমন্বিত প্ল্যাটফর্ম।"
                : "medilink is a Government Digital Health Initiative in Bangladesh, dedicated to real-time emergency blood donor matching across all 64 districts, 100% free doctor telemedicine consultations, and verified medical guidelines."}
            </p>

            {/* Emergency Hotline Badges */}
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-muted mb-2.5">
                {isBn ? "২৪/৭ জরুরি সরকারি হেল্পলাইন" : "24/7 Government Emergency Helplines"}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="tel:16263"
                  aria-label={isBn ? "স্বাস্থ্য বাতায়ন ১৬২৬৩ এ কল করুন" : "Call Shasthyo Batayon 16263"}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blood/10 border border-blood/30 px-3 py-1.5 text-xs font-bold text-blood hover:bg-blood hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blood"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>১৬২৬৩ {isBn ? "স্বাস্থ্য বাতায়ন" : "Health Hotline"}</span>
                </a>
                <a
                  href="tel:999"
                  aria-label={isBn ? "জাতীয় জরুরি সেবা ৯৯৯ এ কল করুন" : "Call National Emergency 999"}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-line px-3 py-1.5 text-xs font-bold text-ink hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>৯৯৯ {isBn ? "জরুরি সেবা" : "Emergency"}</span>
                </a>
                <a
                  href="tel:333"
                  aria-label={isBn ? "সরকারি তথ্য সেবা ৩৩৩ এ কল করুন" : "Call Government Services 333"}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-line px-3 py-1.5 text-xs font-bold text-ink hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>৩৩৩ {isBn ? "তথ্য সেবা" : "Citizen Services"}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Column 1: Citizen Services */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink mb-4">
              {isBn ? "নাগরিক স্বাস্থ্য সেবা" : "Citizen Services"}
            </h3>
            <ul className="space-y-2.5 text-sm" aria-label={isBn ? "নাগরিক সেবা তালিকা" : "Citizen services list"}>
              <li>
                <Link
                  to="/donors"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "জরুরি রক্তদাতা খুঁজুন (৬৪ জেলা)" : "Find Blood Donors (64 Districts)"}
                </Link>
              </li>
              <li>
                <Link
                  to="/requests/new"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "রক্তের জরুরি অনুরোধ দিন" : "Request Blood Emergency"}
                </Link>
              </li>
              <li>
                <Link
                  to="/doctors"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "বিনামূল্যে ডাক্তারের পরামর্শ" : "Free Doctor Telemedicine"}
                </Link>
              </li>
              <li>
                <Link
                  to="/articles"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "জাতীয় স্বাস্থ্য নির্দেশিকা ও নিবন্ধ" : "National Health Advisories"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Emergency & Helplines */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink mb-4">
              {isBn ? "জরুরি ও সহায়তা" : "Emergency & Support"}
            </h3>
            <ul className="space-y-2.5 text-sm" aria-label={isBn ? "জরুরি সহায়তা তালিকা" : "Emergency support list"}>
              <li>
                <Link
                  to="/helpline"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "সার্বক্ষণিক জরুরি হেল্পলাইন" : "24/7 Emergency Helplines"}
                </Link>
              </li>
              <li>
                <Link
                  to="/complain"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "অভিযোগ ও প্রতিকার সেল" : "Grievance Redressal Cell"}
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "নাগরিক যোগাযোগ" : "Contact Citizen Support"}
                </Link>
              </li>
              <li>
                <Link
                  to="/donors"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "কাছের ব্লাড ব্যাংক নেটওয়ার্ক" : "Blood Bank Network"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: About & Governance */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink mb-4">
              {isBn ? "পরিচিতি ও নীতিমালা" : "About & Governance"}
            </h3>
            <ul className="space-y-2.5 text-sm" aria-label={isBn ? "নীতিমালা ও প্রবেশাধিকার তালিকা" : "Governance and access list"}>
              <li>
                <Link
                  to="/about"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "মেডিলিঙ্ক সম্পর্কে" : "About medilink"}
                </Link>
              </li>
              <li>
                <Link
                  to="/legal"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "ব্যবহারের শর্তাবলি ও গোপনীয়তা" : "Terms of Service & Privacy"}
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "ডাক্তার পোর্টাল" : "Doctor Portal"}
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="text-muted hover:text-brand transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-xs"
                >
                  {isBn ? "অ্যাডমিন প্যানেল" : "Admin Panel"}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright & official disclaimer */}
        <div className="mt-12 pt-6 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-subtle">
          <div>
            <p>
              © {new Date().getFullYear()} {isBn ? "মেডিলিঙ্ক (medilink)" : "medilink"} · {t("footer.rights")}
            </p>
            <p className="mt-1 text-muted">
              {isBn
                ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকারের ডিজিটাল স্বাস্থ্য উদ্যোগ · ৬৪টি জেলায় জরুরি রক্ত ও বিনামূল্যে চিকিৎসা সেবা"
                : "Government Digital Health Initiative of Bangladesh · Emergency Blood Matching & Free Care across 64 Districts"}
            </p>
          </div>
          <div className="text-xs text-muted max-w-sm sm:text-right">
            <p>{t("footer.notice")}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

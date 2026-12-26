"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  BookOpen,
  MapPin,
  Menu,
  Users,
  X,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { ADMIN_LOCALES } from "@/i18n/admin-locales";
import { useAdmin } from "./AdminProvider";
import { Button } from "./ui/primitives";

/**
 * The frame every admin page renders inside: a fixed sidebar, a top bar, and
 * the authentication gate.
 *
 * Navigation is by route rather than by local tab state. The previous version
 * kept the active view in a useState inside the dashboard component, so all
 * three views shared one URL — the back button left the panel entirely, and a
 * view could not be linked to or bookmarked.
 */

// `key` indexes admin.nav rather than holding the label, so the sidebar reads
// in the operator's language without duplicating this list per locale.
const NAV_ITEMS = [
  { href: "/admin", key: "dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/courses", key: "courses", icon: BookOpen, exact: false },
  { href: "/admin/applications", key: "applications", icon: ClipboardList, exact: false },
  { href: "/admin/teachers", key: "teachers", icon: Users, exact: false },
  { href: "/admin/branches", key: "branches", icon: MapPin, exact: false },
] as const;

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const t = useTranslations("admin.nav");

  return (
    <nav className="flex-1 px-3 py-4 space-y-0.5" aria-label={t("aria")}>
      {NAV_ITEMS.map(({ href, key, icon: Icon, exact }) => {
        const isActive = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              // Taller rows below lg, where this list lives in the touch drawer.
              "flex items-center gap-3 rounded-lg px-3 py-3 lg:py-2 text-sm font-medium transition-colors",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600",
              isActive
                ? "bg-green-50 text-green-700 shadow-[inset_2px_0_0_0_var(--color-green-400)]"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <Icon
              size={18}
              className={isActive ? "text-green-700" : "text-slate-500"}
              aria-hidden="true"
            />
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand({ children }: { children?: React.ReactNode }) {
  const t = useTranslations("admin");

  return (
    <div className="flex items-center gap-2.5 h-16 px-5 border-b border-dark-border">
      <span className="grid place-items-center w-8 h-8 rounded-lg bg-green-700 text-white font-bold text-sm shrink-0">
        IA
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-900 leading-tight truncate">
          IT ADIS
        </span>
        <span className="block text-[11px] text-slate-500 leading-tight">
          {t("brandSubtitle")}
        </span>
      </span>
      {children}
    </div>
  );
}

export function AdminShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, isAuthenticated, isLoading, logout } = useAdmin();
  const router = useRouter();
  const t = useTranslations("admin");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // While the drawer is open: Escape closes it, and the page underneath does
  // not scroll when the operator swipes inside the menu.
  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    // Wait for the provider to finish reading storage. Redirecting before that
    // bounced an authenticated operator back to the login screen on every
    // full page load.
    if (!isLoading && !isAuthenticated) {
      router.replace("/admin/login");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated || !user) {
    return (
      <div className="min-h-screen grid place-items-center bg-dark">
        <div className="text-center">
          <div
            className="w-8 h-8 mx-auto mb-3 rounded-full border-2 border-slate-200 border-t-green-400 animate-spin"
            aria-hidden="true"
          />
          <p className="text-sm text-slate-500">
            {isLoading ? t("session.checking") : t("session.redirecting")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-dark-card border-r border-dark-border">
        <Brand />
        <SidebarNav />
        <div className="p-3 border-t border-dark-border">
          <Button variant="ghost" size="sm" onClick={logout} className="w-full justify-start">
            <LogOut size={16} aria-hidden="true" />
            {t("nav.signOut")}
          </Button>
        </div>
      </aside>

      {/* Mobile drawer. Always mounted so it can slide in and out; `inert`
          keeps the closed drawer out of the tab order and screen readers. */}
      <div
        className={cn(
          "lg:hidden fixed inset-0 z-50",
          mobileNavOpen ? "pointer-events-auto" : "pointer-events-none"
        )}
        inert={!mobileNavOpen}
      >
        <div
          className={cn(
            "absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-200",
            mobileNavOpen ? "opacity-100" : "opacity-0"
          )}
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
        <aside
          id="admin-mobile-nav"
          className={cn(
            "relative flex h-full w-72 max-w-[85vw] flex-col bg-dark-card border-r border-dark-border",
            "transition-transform duration-200 ease-out",
            // The shadow only while open: a parked drawer would otherwise
            // cast it onto the left edge of the page.
            mobileNavOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
          )}
        >
          <Brand>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="ml-auto grid place-items-center w-10 h-10 -mr-2 rounded-lg text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              aria-label={t("nav.close")}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </Brand>
          <div className="flex-1 overflow-y-auto">
            <SidebarNav onNavigate={() => setMobileNavOpen(false)} />
          </div>
          <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-dark-border space-y-2">
            {/* The header has no room for the operator's name on a phone, so
                the drawer carries it. */}
            <div className="flex items-center gap-2.5 px-2 py-1">
              <span
                className="grid place-items-center w-8 h-8 rounded-full bg-green-100 text-green-700 text-xs font-semibold ring-1 ring-green-600/30 shrink-0"
                aria-hidden="true"
              >
                {initialsOf(user.name)}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-slate-900 leading-tight truncate">
                  {user.name}
                </span>
                <span className="block text-[11px] text-slate-500 leading-tight truncate">
                  {user.email}
                </span>
              </span>
            </div>
            <Button variant="ghost" onClick={logout} className="w-full justify-start">
              <LogOut size={16} aria-hidden="true" />
              {t("nav.signOut")}
            </Button>
          </div>
        </aside>
      </div>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 flex items-center gap-2 sm:gap-3 h-16 px-3 sm:px-6 bg-dark/85 backdrop-blur-xl border-b border-dark-border">
          <button
            type="button"
            onClick={() => setMobileNavOpen((open) => !open)}
            className="lg:hidden grid place-items-center w-10 h-10 shrink-0 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            aria-label={mobileNavOpen ? t("nav.close") : t("nav.open")}
            aria-expanded={mobileNavOpen}
            aria-controls="admin-mobile-nav"
          >
            <Menu size={18} aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="text-[15px] font-semibold text-slate-900 truncate">{title}</h1>
            {description && (
              <p className="text-xs text-slate-500 truncate">{description}</p>
            )}
          </div>

          {actions && <div className="shrink-0 flex items-center gap-2">{actions}</div>}

          <div className="shrink-0">
            <LanguageSwitcher locales={ADMIN_LOCALES} />
          </div>

          <div className="hidden sm:flex items-center gap-2.5 pl-3 ml-1 border-l border-dark-border">
            <span
              className="grid place-items-center w-8 h-8 rounded-full bg-green-100 text-green-700 text-xs font-semibold ring-1 ring-green-600/30"
              aria-hidden="true"
            >
              {initialsOf(user.name)}
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-medium text-slate-900 leading-tight truncate max-w-[10rem]">
                {user.name}
              </span>
              <span className="block text-[11px] text-slate-500 leading-tight truncate max-w-[10rem]">
                {user.email}
              </span>
            </span>
          </div>
        </header>

        <main className="p-3 sm:p-6 max-w-7xl">{children}</main>
      </div>
    </div>
  );
}

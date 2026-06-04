"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  {
    href: "/dashboard",
    label: "Today",
    icon: (active: boolean) => (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <rect x="3" y="4" width="18" height="18" rx="3" strokeLinecap="round" strokeLinejoin="round" />
        <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    ),
  },
  {
    href: "/ask-lifelens",
    label: "Insights",
    icon: (active: boolean) => (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.9V17h8v-2.1A7 7 0 0012 2z" />
      </svg>
    ),
  },
  {
    href: "/journey",
    label: "Journey",
    icon: (active: boolean) => (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.5C10 4.5 6 4 3 5v14c3-1 7-.5 9 2 2-2.5 6-3 9-2V5c-3-1-7-.5-9 1.5z" />
        <path strokeLinecap="round" d="M12 6.5v15" />
      </svg>
    ),
  },
  {
    href: "/food-log",
    label: "Food Log",
    icon: (active: boolean) => (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M3 12h18M3 18h18" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 3v3m4-3v3m4-3v3" />
      </svg>
    ),
  },
  {
    href: "/profile",
    label: "Profile",
    icon: (active: boolean) => (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a5 5 0 100 10A5 5 0 0012 2z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 20a8 8 0 0116 0" />
      </svg>
    ),
  },
  {
    href: "/settings/morning-coach",
    label: "Coach",
    icon: (active: boolean) => (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <circle cx="12" cy="12" r="4" strokeLinecap="round" strokeLinejoin="round" />
        <path strokeLinecap="round" d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    ),
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="hidden md:flex flex-col w-56 min-h-screen shrink-0 fixed left-0 top-0 z-40"
      style={{
        background: "var(--ll-surface-container-low)",
        borderRight: "1px solid var(--ll-outline-variant)",
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5" style={{ borderBottom: "1px solid var(--ll-outline-variant)" }}>
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "var(--ll-primary)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </div>
        <span style={{ fontFamily: "Manrope, sans-serif", fontWeight: 800, fontSize: 16, color: "var(--ll-on-surface)", letterSpacing: "-0.01em" }}>
          LifeLens
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150"
              style={
                active
                  ? {
                      background: "var(--ll-primary)",
                      color: "var(--ll-on-primary)",
                    }
                  : {
                      color: "var(--ll-on-surface-variant)",
                    }
              }
            >
              {item.icon(active)}
              <span style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 14, fontWeight: 600 }}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="px-5 py-4" style={{ borderTop: "1px solid var(--ll-outline-variant)" }}>
        <p style={{ fontFamily: "Plus Jakarta Sans, sans-serif", fontSize: 11, color: "var(--ll-outline)" }}>
          LifeLens AI
        </p>
      </div>
    </aside>
  );
}

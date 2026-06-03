"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  {
    href: "/dashboard",
    label: "Today",
    icon: (filled: boolean) => (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={filled ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M3 9.75L12 3l9 6.75V20a1 1 0 01-1 1H5a1 1 0 01-1-1V9.75z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 21V12h6v9" />
      </svg>
    ),
  },
  {
    href: "/reflections",
    label: "Reflect",
    icon: (filled: boolean) => (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={filled ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75
             m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
      </svg>
    ),
  },
  {
    href: "/ask-lifelens",
    label: "Ask",
    icon: (filled: boolean) => (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={filled ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M8 9h8M8 13h5M3 20.29V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H7l-4 3.29z" />
      </svg>
    ),
  },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 pt-3 pb-8"
      style={{
        background: "rgba(245,243,238,0.9)",
        backdropFilter: "blur(20px)",
        borderTop: "1px solid var(--ll-outline-variant)",
        borderTopLeftRadius: "20px",
        borderTopRightRadius: "20px",
      }}
    >
      {items.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col items-center justify-center gap-0.5 px-6 py-1.5 transition-all duration-200"
            style={
              active
                ? {
                    background: "var(--ll-primary-container)",
                    color: "var(--ll-on-primary-container)",
                    borderRadius: "9999px",
                  }
                : { color: "var(--ll-on-surface-variant)" }
            }
          >
            {item.icon(active)}
            <span
              style={{
                fontFamily: "Plus Jakarta Sans, sans-serif",
                fontSize: "10px",
                fontWeight: 600,
                letterSpacing: "0.07em",
              }}
            >
              {item.label.toUpperCase()}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  {
    href: "/dashboard",
    label: "Today",
    icon: (active: boolean) => (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <rect x="3" y="4" width="18" height="18" rx="3" strokeLinecap="round" strokeLinejoin="round" />
        <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    ),
  },
  {
    href: "/ask-lifelens",
    label: "Insights",
    icon: (active: boolean) => (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.9V17h8v-2.1A7 7 0 0012 2z" />
      </svg>
    ),
  },
  {
    href: "/journey",
    label: "Journey",
    icon: (active: boolean) => (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M12 6.5C10 4.5 6 4 3 5v14c3-1 7-.5 9 2 2-2.5 6-3 9-2V5c-3-1-7-.5-9 1.5z" />
        <path strokeLinecap="round" d="M12 6.5v15" />
      </svg>
    ),
  },
  {
    href: "/food-log",
    label: "Food",
    icon: (active: boolean) => (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3a9 9 0 11-9 9 9 9 0 019-9zM12 7v5l3 3" />
        <path strokeLinecap="round" d="M8.5 12.5l2 2 3.5-3.5"/>
      </svg>
    ),
  },
  {
    href: "/profile",
    label: "Profile",
    icon: (active: boolean) => (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a5 5 0 100 10A5 5 0 0012 2z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 20a8 8 0 0116 0" />
      </svg>
    ),
  },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 pt-3"
      style={{
        background: "rgba(245,243,238,0.92)",
        backdropFilter: "blur(20px)",
        borderTop: "1px solid var(--ll-outline-variant)",
        borderTopLeftRadius: "20px",
        borderTopRightRadius: "20px",
        paddingBottom: "max(1.25rem, env(safe-area-inset-bottom, 1.25rem))",
      }}
    >
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col items-center justify-center gap-1 px-4 py-2 transition-all duration-200"
            style={
              active
                ? {
                    background: "var(--ll-primary)",
                    color: "var(--ll-on-primary)",
                    borderRadius: "9999px",
                    minWidth: 80,
                  }
                : {
                    color: "var(--ll-on-surface-variant)",
                    minWidth: 60,
                  }
            }
          >
            {item.icon(active)}
            <span
              style={{
                fontFamily: "Plus Jakarta Sans, sans-serif",
                fontSize: "10px",
                fontWeight: 600,
                letterSpacing: "0.05em",
              }}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

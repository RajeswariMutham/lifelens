"use client";

export default function TopBar() {
  return (
    <header
      className="ll-topbar sticky top-0 z-40 border-b"
      style={{
        background: "rgba(251,249,244,0.92)",
        backdropFilter: "blur(12px)",
        borderColor: "var(--ll-outline-variant)",
      }}
    >
      <div className="flex justify-between items-center w-full px-6 py-3 max-w-5xl mx-auto">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full overflow-hidden shrink-0 flex items-center justify-center"
            style={{ background: "var(--ll-surface-container)", border: "1px solid var(--ll-outline-variant)" }}
          >
            {/* Profile avatar placeholder */}
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}
              style={{ color: "var(--ll-primary)" }}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <span
            className="font-display font-bold tracking-tight"
            style={{ color: "var(--ll-primary)", fontSize: "20px", fontFamily: "Manrope, sans-serif" }}
          >
            LifeLens
          </span>
        </div>

        {/* Calendar icon */}
        <button
          className="touch-target flex items-center justify-center p-2 rounded-full hover:opacity-70 transition-opacity"
          style={{ color: "var(--ll-primary)" }}
          aria-label="Open calendar"
        >
          <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </button>
      </div>
    </header>
  );
}

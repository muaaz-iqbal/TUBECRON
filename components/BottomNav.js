"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = {
  dashboard: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  ),
  videos: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="5" width="19" height="14" rx="3" />
      <path d="M10 9.5v5l4.5-2.5z" fill="currentColor" stroke="none" />
    </svg>
  ),
  cron: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9.5V13l2.5 2" />
      <path d="M9 2.5h6" />
    </svg>
  ),
  admin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z" />
      <path d="M9.5 12l1.8 1.8 3.4-3.6" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19 12a7 7 0 0 0-.14-1.4l2-1.56-2-3.46-2.35.95A7 7 0 0 0 14.2 5.2L13.8 2.6h-4L9.4 5.2a7 7 0 0 0-2.3 1.33l-2.36-.95-2 3.46 2 1.56A7 7 0 0 0 4.6 12c0 .48.05.94.14 1.4l-2 1.56 2 3.46 2.35-.95a7 7 0 0 0 2.31 1.33l.4 2.6h4l.4-2.6a7 7 0 0 0 2.31-1.33l2.35.95 2-3.46-2-1.56c.09-.46.14-.92.14-1.4z" />
    </svg>
  ),
};

export default function BottomNav({ isAdmin }) {
  const path = usePathname();
  const items = [
    { href: "/dashboard", key: "dashboard", label: "Home" },
    { href: "/videos", key: "videos", label: "Videos" },
    { href: "/cron", key: "cron", label: "Cron" },
    ...(isAdmin ? [{ href: "/admin", key: "admin", label: "Admin" }] : []),
    { href: "/settings", key: "settings", label: "Settings" },
  ];

  return (
    <nav className="bottom-nav">
      {items.map((it) => {
        const active = path === it.href || path.startsWith(it.href + "/");
        return (
          <Link key={it.key} href={it.href} className={active ? "active" : ""}>
            {ICONS[it.key]}
            <span>{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

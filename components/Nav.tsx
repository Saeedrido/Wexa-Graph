"use client";

import Link from "next/link";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/developers", label: "Developers" },
  { href: "/projects", label: "Projects" },
  { href: "/skills", label: "Skills" },
  { href: "/recommend", label: "Recommend" },
  { href: "/matching", label: "Matching" },
  { href: "/graph", label: "Graph" },
];

export default function Nav() {
  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4 overflow-x-auto">
        <span className="font-extrabold text-indigo-600 whitespace-nowrap">WexaGraph</span>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="text-sm text-slate-600 hover:text-indigo-600 whitespace-nowrap"
          >
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

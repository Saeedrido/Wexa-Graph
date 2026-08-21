"use client";

import Link from "next/link";

export function StatCard({
  label,
  value,
  href,
}: {
  label: string;
  value: number;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="block bg-white border border-slate-200 rounded-xl p-4 hover:border-indigo-400 transition"
    >
      <div className="text-3xl font-bold text-indigo-600">{value}</div>
      <div className="text-sm text-slate-500 mt-1">{label}</div>
    </Link>
  );
}

export function QuickLink({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="block bg-white border border-slate-200 rounded-xl p-4 hover:border-indigo-400 transition"
    >
      <div className="font-semibold text-slate-800">{title}</div>
      <div className="text-sm text-slate-500 mt-1">{description}</div>
    </Link>
  );
}

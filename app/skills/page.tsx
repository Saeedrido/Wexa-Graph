"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { Loading, Empty, ErrorView } from "@/components/States";
import { getJson } from "@/lib/client";
import type { SkillSummary } from "@/lib/types";

export default function SkillsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [data, setData] = useState<SkillSummary[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setErr(null);
    getJson<{ data: SkillSummary[] }>("/api/skills")
      .then((r) => setData(r.data))
      .catch((e) => setErr(e.message));
  }, []);

  const categories = useMemo(
    () => Array.from(new Set((data ?? []).map((s) => s.category))).sort(),
    [data],
  );

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (s) =>
          (category === "all" || s.category === category) &&
          s.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [data, search, category],
  );

  return (
    <main>
      <div className="max-w-6xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Skill Explorer</h1>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <SearchBar value={search} onChange={setSearch} placeholder="Search skills by name…" />
          </div>
          <select
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4">
          {err && <ErrorView message={err} />}
          {!err && !data && <Loading />}
          {data && filtered.length === 0 && <Empty message="No skills match your filters." />}
          {filtered.length > 0 && (
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/skills/${s.id}`}
                    className="block bg-white border border-slate-200 rounded-xl p-4 hover:border-indigo-400 transition"
                  >
                    <div className="font-semibold text-slate-800">{s.name}</div>
                    <div className="text-sm text-slate-500">{s.category}</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}

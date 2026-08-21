"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { Loading, Empty, ErrorView } from "@/components/States";
import { getJson } from "@/lib/client";
import type { DeveloperSummary } from "@/lib/types";

export default function DevelopersPage() {
  const [search, setSearch] = useState("");
  const [data, setData] = useState<DeveloperSummary[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setErr(null);
    const t = setTimeout(() => {
      getJson<{ data: DeveloperSummary[] }>(`/api/developers?search=${encodeURIComponent(search)}`)
        .then((r) => setData(r.data))
        .catch((e) => setErr(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <main>
      <div className="max-w-6xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Developer Explorer</h1>
        <SearchBar value={search} onChange={setSearch} placeholder="Search developers by name…" />

        <div className="mt-4">
          {err && <ErrorView message={err} />}
          {!err && !data && <Loading />}
          {data && data.length === 0 && <Empty message="No developers match your search." />}
          {data && data.length > 0 && (
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/developers/${d.id}`}
                    className="block bg-white border border-slate-200 rounded-xl p-4 hover:border-indigo-400 transition"
                  >
                    <div className="font-semibold text-slate-800">{d.name}</div>
                    <div className="text-sm text-slate-500">{d.title}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      {d.location} · {d.yearsExperience} yrs exp
                    </div>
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

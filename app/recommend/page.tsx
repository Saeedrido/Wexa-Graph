"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { Loading, Empty, ErrorView } from "@/components/States";
import { getJson } from "@/lib/client";
import type { DeveloperSummary, RecommendProject } from "@/lib/types";

export default function RecommendPage() {
  const [developerId, setDeveloperId] = useState<string | null>(null);
  const [picker, setPicker] = useState("");
  const [devs, setDevs] = useState<DeveloperSummary[] | null>(null);
  const [recs, setRecs] = useState<RecommendProject[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("developerId");
    if (id) setDeveloperId(id);
  }, []);

  useEffect(() => {
    if (!developerId) return;
    setRecs(null);
    setErr(null);
    getJson<{ data: RecommendProject[] }>(`/api/recommend/projects?developerId=${developerId}`)
      .then((r) => setRecs(r.data))
      .catch((e) => setErr(e.message));
  }, [developerId]);

  function onPick(q: string) {
    setPicker(q);
    if (!q) {
      setDevs(null);
      return;
    }
    getJson<{ data: DeveloperSummary[] }>(`/api/developers?search=${encodeURIComponent(q)}`)
      .then((r) => setDevs(r.data))
      .catch(() => setDevs(null));
  }

  return (
    <main>
      <div className="max-w-4xl mx-auto p-4">
        <Link href="/" className="text-sm text-indigo-600 hover:underline">← Dashboard</Link>
        <h1 className="text-2xl font-bold mt-2">Recommend Projects for a Developer</h1>

        {!developerId && (
          <div className="mt-4">
            <p className="text-sm text-slate-500 mb-2">Search for a developer to see project recommendations.</p>
            <SearchBar value={picker} onChange={onPick} placeholder="Search developers…" />
            {devs && (
              <ul className="mt-3 grid sm:grid-cols-2 gap-2">
                {devs.map((d) => (
                  <li key={d.id}>
                    <button
                      onClick={() => setDeveloperId(d.id)}
                      className="w-full text-left bg-white border border-slate-200 rounded-lg p-3 hover:border-indigo-400"
                    >
                      <div className="font-medium">{d.name}</div>
                      <div className="text-xs text-slate-400">{d.title}</div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {developerId && (
          <>
            <div className="mt-4 bg-indigo-50 border border-indigo-200 rounded-lg p-4 text-sm text-indigo-800">
              <strong>How this works:</strong> we start from the skills this developer has, then look at
              skills <em>related</em> to them, and find projects that need those skills. The score is how many
              required (or related) skills the developer matches — a multi-hop traversal across the graph.
            </div>

            <div className="mt-3">
              <button
                onClick={() => {
                  setDeveloperId(null);
                  setRecs(null);
                }}
                className="text-sm text-indigo-600 hover:underline"
              >
                ← Choose a different developer
              </button>
            </div>

            {err && <div className="mt-3"><ErrorView message={err} /></div>}
            {!err && !recs && <Loading />}
            {recs && recs.length === 0 && (
              <Empty message="No projects matched this developer's skills or related skills." />
            )}
            {recs && recs.length > 0 && (
              <ul className="mt-3 space-y-2">
                {recs.map((p) => (
                  <li key={p.id} className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <Link href={`/projects/${p.id}`} className="font-semibold text-slate-800 hover:underline">
                        {p.name}
                      </Link>
                      <span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-1 rounded-full">
                        match score {p.matchScore}
                      </span>
                    </div>
                    <div className="text-sm text-slate-500">{p.domain}</div>
                    <p className="text-xs text-slate-400 mt-1">
                      Recommended because this project needs skills you have or that are closely related to your skills.
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </main>
  );
}

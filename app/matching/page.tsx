"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { Loading, Empty, ErrorView } from "@/components/States";
import { getJson } from "@/lib/client";
import type { ProjectSummary, MatchDeveloper } from "@/lib/types";

export default function MatchingPage() {
  const [projectId, setProjectId] = useState<string | null>(null);
  const [picker, setPicker] = useState("");
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [matches, setMatches] = useState<MatchDeveloper[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("projectId");
    if (id) setProjectId(id);
  }, []);

  useEffect(() => {
    if (!projectId) return;
    setMatches(null);
    setErr(null);
    getJson<{ data: MatchDeveloper[] }>(`/api/recommend/developers?projectId=${projectId}`)
      .then((r) => setMatches(r.data))
      .catch((e) => setErr(e.message));
  }, [projectId]);

  function onPick(q: string) {
    setPicker(q);
    if (!q) {
      setProjects(null);
      return;
    }
    getJson<{ data: ProjectSummary[] }>(`/api/projects?search=${encodeURIComponent(q)}`)
      .then((r) => setProjects(r.data))
      .catch(() => setProjects(null));
  }

  return (
    <main>
      <div className="max-w-4xl mx-auto p-4">
        <Link href="/" className="text-sm text-indigo-600 hover:underline">← Dashboard</Link>
        <h1 className="text-2xl font-bold mt-2">Match Developers to a Project</h1>

        {!projectId && (
          <div className="mt-4">
            <p className="text-sm text-slate-500 mb-2">Search for a project to rank developers by skill coverage.</p>
            <SearchBar value={picker} onChange={onPick} placeholder="Search projects…" />
            {projects && (
              <ul className="mt-3 grid sm:grid-cols-2 gap-2">
                {projects.map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => setProjectId(p.id)}
                      className="w-full text-left bg-white border border-slate-200 rounded-lg p-3 hover:border-indigo-400"
                    >
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-slate-400">{p.domain}</div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {projectId && (
          <>
            <div className="mt-3">
              <button
                onClick={() => {
                  setProjectId(null);
                  setMatches(null);
                }}
                className="text-sm text-indigo-600 hover:underline"
              >
                ← Choose a different project
              </button>
            </div>

            {err && <div className="mt-3"><ErrorView message={err} /></div>}
            {!err && !matches && <Loading />}
            {matches && matches.length === 0 && <Empty message="No developers matched this project's skills." />}
            {matches && matches.length > 0 && (
              <ul className="mt-3 space-y-2">
                {matches.map((m, i) => {
                  const tone =
                    m.coveragePct >= 67
                      ? "bg-green-500"
                      : m.coveragePct >= 34
                      ? "bg-amber-500"
                      : "bg-red-400";
                  return (
                    <li key={m.id} className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400">#{i + 1}</span>
                          <Link href={`/developers/${m.id}`} className="font-semibold text-slate-800 hover:underline">
                            {m.name}
                          </Link>
                        </div>
                        <span className="text-sm font-semibold text-slate-700">{m.coveragePct}% match</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded mt-2">
                        <div className={`h-2 ${tone} rounded`} style={{ width: `${m.coveragePct}%` }} />
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {m.matched} of {m.required} required skills
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </main>
  );
}

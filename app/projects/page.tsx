"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { Loading, Empty, ErrorView } from "@/components/States";
import { getJson } from "@/lib/client";
import type { ProjectSummary } from "@/lib/types";

export default function ProjectsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [data, setData] = useState<ProjectSummary[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setErr(null);
    getJson<{ data: ProjectSummary[] }>("/api/projects")
      .then((r) => setData(r.data))
      .catch((e) => setErr(e.message));
  }, []);

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (p) =>
          (status === "all" || p.status === status) &&
          p.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [data, search, status],
  );

  return (
    <main>
      <div className="max-w-6xl mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Project Explorer</h1>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <SearchBar value={search} onChange={setSearch} placeholder="Search projects by name…" />
          </div>
          <select
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <div className="mt-4">
          {err && <ErrorView message={err} />}
          {!err && !data && <Loading />}
          {data && filtered.length === 0 && <Empty message="No projects match your filters." />}
          {filtered.length > 0 && (
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/projects/${p.id}`}
                    className="block bg-white border border-slate-200 rounded-xl p-4 hover:border-indigo-400 transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-slate-800">{p.name}</div>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          p.status === "active" ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <div className="text-sm text-slate-500">{p.domain}</div>
                    <div className="text-xs text-slate-400 mt-1 line-clamp-2">{p.description}</div>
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

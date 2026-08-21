"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { Empty, ErrorView } from "@/components/States";
import { NodeGraph } from "@/components/NodeGraph";
import { getJson } from "@/lib/client";
import type { Neighborhood } from "@/lib/types";

type NodeType = "Developer" | "Project" | "Skill";
const types: NodeType[] = ["Developer", "Project", "Skill"];

export default function GraphPage() {
  const [type, setType] = useState<NodeType>("Developer");
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<{ id: string; name: string }[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [data, setData] = useState<Neighborhood | null>(null);
  const [err, setErr] = useState<string | null>(null);

  function searchNodes(q: string) {
    setSearch(q);
    if (!q) {
      setResults(null);
      return;
    }
    const endpoint =
      type === "Developer" ? "developers" : type === "Project" ? "projects" : "skills";
    getJson<{ data: { id: string; name: string }[] }>(
      `/api/${endpoint}?search=${encodeURIComponent(q)}`,
    )
      .then((r) => setResults(r.data))
      .catch(() => setResults(null));
  }

  useEffect(() => {
    setResults(null);
    setSelected(null);
    setData(null);
    setSearch("");
  }, [type]);

  useEffect(() => {
    if (!selected) return;
    setData(null);
    setErr(null);
    getJson<Neighborhood>(`/api/graph/neighborhood?id=${selected}`)
      .then(setData)
      .catch((e) => setErr(e.message));
  }, [selected]);

  return (
    <main>
      <div className="max-w-4xl mx-auto p-4">
        <Link href="/" className="text-sm text-indigo-600 hover:underline">← Dashboard</Link>
        <h1 className="text-2xl font-bold mt-2">Graph Relationship View</h1>
        <p className="text-sm text-slate-500">
          Pick a node type, search, then select a node to see its direct connections.
        </p>

        <div className="flex gap-2 mt-4">
          {types.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`px-3 py-1.5 rounded-lg text-sm ${
                type === t ? "bg-indigo-600 text-white" : "bg-white border border-slate-300 text-slate-600"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-3">
          <SearchBar value={search} onChange={searchNodes} placeholder={`Search ${type.toLowerCase()}s…`} />
          {results && (
            <ul className="mt-2 grid sm:grid-cols-2 gap-2">
              {results.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => setSelected(r.id)}
                    className="w-full text-left bg-white border border-slate-200 rounded-lg p-3 hover:border-indigo-400"
                  >
                    {r.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-4">
          {err && <ErrorView message={err} />}
          {!err && !data && <Empty message="Select a node above to visualize its connections." />}
          {data && (
            <>
              <NodeGraph data={data} />
              <div className="mt-3">
                <h2 className="font-semibold text-slate-700 mb-1">Connections</h2>
                {data.neighbors.length === 0 ? (
                  <p className="text-sm text-slate-400">No direct connections.</p>
                ) : (
                  <ul className="text-sm text-slate-600 space-y-1">
                    {data.neighbors.map((n, i) => (
                      <li key={i}>
                        <span className="text-slate-400">{n.rel}</span> → {n.label}: <strong>{n.name}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

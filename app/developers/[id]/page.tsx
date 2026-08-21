"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loading, Empty, ErrorView } from "@/components/States";
import { getJson } from "@/lib/client";
import type { DeveloperDetail } from "@/lib/types";

export default function DeveloperDetailPage({ params }: { params: { id: string } }) {
  const [dev, setDev] = useState<DeveloperDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getJson<DeveloperDetail>(`/api/developers/${params.id}`)
      .then(setDev)
      .catch((e) => setErr(e.message));
  }, [params.id]);

  return (
    <main>
      <div className="max-w-4xl mx-auto p-4">
        <Link href="/developers" className="text-sm text-indigo-600 hover:underline">
          ← Back to developers
        </Link>

        {err && <div className="mt-4"><ErrorView message={err} /></div>}
        {!err && !dev && <Loading />}

        {dev && (
          <>
            <div className="mt-3 bg-white border border-slate-200 rounded-xl p-5">
              <h1 className="text-2xl font-bold">{dev.name}</h1>
              <p className="text-slate-500">{dev.title}</p>
              <p className="text-sm text-slate-400">
                {dev.location} · {dev.yearsExperience} years experience
              </p>
              <Link
                href={`/recommend?developerId=${dev.id}`}
                className="inline-block mt-4 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700"
              >
                Find recommended projects →
              </Link>
            </div>

            <Section title="Skills">
              {dev.skills.length === 0 ? (
                <Empty message="No skills recorded." />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {dev.skills.map((s) => (
                    <span key={s.name} className="bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-3 py-1 text-sm">
                      {s.name} · level {s.level}
                    </span>
                  ))}
                </div>
              )}
            </Section>

            <Section title="Projects worked on">
              {dev.projects.length === 0 ? (
                <Empty message="No projects recorded." />
              ) : (
                <ul className="grid sm:grid-cols-2 gap-2">
                  {dev.projects.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/projects/${p.id}`}
                        className="block bg-white border border-slate-200 rounded-lg p-3 hover:border-indigo-400"
                      >
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-slate-400">
                          {p.role} · {p.status}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Co-workers">
              {dev.coWorkers.length === 0 ? (
                <Empty message="No co-workers found (no shared projects)." />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {dev.coWorkers.map((c) => (
                    <Link
                      key={c.id}
                      href={`/developers/${c.id}`}
                      className="bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full px-3 py-1 text-sm hover:bg-indigo-100"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
            </Section>
          </>
        )}
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="font-semibold text-slate-700 mb-2">{title}</h2>
      {children}
    </section>
  );
}

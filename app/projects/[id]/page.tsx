"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loading, Empty, ErrorView } from "@/components/States";
import { getJson } from "@/lib/client";
import type { ProjectDetail } from "@/lib/types";

export default function ProjectDetailPage({ params }: { params: { id: string } }) {
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getJson<ProjectDetail>(`/api/projects/${params.id}`)
      .then(setProject)
      .catch((e) => setErr(e.message));
  }, [params.id]);

  return (
    <main>
      <div className="max-w-4xl mx-auto p-4">
        <Link href="/projects" className="text-sm text-indigo-600 hover:underline">
          ← Back to projects
        </Link>

        {err && <div className="mt-4"><ErrorView message={err} /></div>}
        {!err && !project && <Loading />}

        {project && (
          <>
            <div className="mt-3 bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h1 className="text-2xl font-bold">{project.name}</h1>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    project.status === "active" ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {project.status}
                </span>
              </div>
              <p className="text-slate-500">{project.domain}</p>
              <p className="text-sm text-slate-600 mt-2">{project.description}</p>
              <Link
                href={`/matching?projectId=${project.id}`}
                className="inline-block mt-4 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700"
              >
                Find matching developers →
              </Link>
            </div>

            <Section title="Required skills">
              {project.requiredSkills.length === 0 ? (
                <Empty message="No required skills recorded." />
              ) : (
                <ul className="space-y-2">
                  {project.requiredSkills.map((s) => (
                    <li key={s.name} className="bg-white border border-slate-200 rounded-lg p-3">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{s.name}</span>
                        <span className="text-slate-400">importance {s.importance}/5</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded mt-1">
                        <div
                          className="h-2 bg-sky-500 rounded"
                          style={{ width: `${(s.importance / 5) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Team">
              {project.team.length === 0 ? (
                <Empty message="No team members recorded." />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {project.team.map((m) => (
                    <Link
                      key={m.id}
                      href={`/developers/${m.id}`}
                      className="bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full px-3 py-1 text-sm hover:bg-indigo-100"
                    >
                      {m.name} · {m.role}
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

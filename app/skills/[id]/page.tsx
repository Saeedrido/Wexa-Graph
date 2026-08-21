"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loading, Empty, ErrorView } from "@/components/States";
import { getJson } from "@/lib/client";
import type { SkillDetail } from "@/lib/types";

export default function SkillDetailPage({ params }: { params: { id: string } }) {
  const [skill, setSkill] = useState<SkillDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getJson<SkillDetail>(`/api/skills/${params.id}`)
      .then(setSkill)
      .catch((e) => setErr(e.message));
  }, [params.id]);

  return (
    <main>
      <div className="max-w-4xl mx-auto p-4">
        <Link href="/skills" className="text-sm text-indigo-600 hover:underline">
          ← Back to skills
        </Link>

        {err && <div className="mt-4"><ErrorView message={err} /></div>}
        {!err && !skill && <Loading />}

        {skill && (
          <>
            <div className="mt-3 bg-white border border-slate-200 rounded-xl p-5">
              <h1 className="text-2xl font-bold">{skill.name}</h1>
              <p className="text-slate-500">{skill.category}</p>
            </div>

            <Section title={`Developers with this skill (${skill.developers.length})`}>
              {skill.developers.length === 0 ? (
                <Empty message="No developers recorded with this skill." />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {skill.developers.map((d) => (
                    <Link
                      key={d.id}
                      href={`/developers/${d.id}`}
                      className="bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full px-3 py-1 text-sm hover:bg-indigo-100"
                    >
                      {d.name} · level {d.level}
                    </Link>
                  ))}
                </div>
              )}
            </Section>

            <Section title="Related skills">
              {skill.relatedSkills.length === 0 ? (
                <Empty message="No related skills recorded." />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {skill.relatedSkills.map((s) => (
                    <Link
                      key={s.id}
                      href={`/skills/${s.id}`}
                      className="bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-3 py-1 text-sm hover:bg-amber-100"
                    >
                      {s.name}
                    </Link>
                  ))}
                </div>
              )}
            </Section>

            <Section title="Projects requiring this skill">
              {skill.projects.length === 0 ? (
                <Empty message="No projects require this skill." />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {skill.projects.map((p) => (
                    <Link
                      key={p.id}
                      href={`/projects/${p.id}`}
                      className="bg-sky-50 text-sky-700 border border-sky-200 rounded-full px-3 py-1 text-sm hover:bg-sky-100"
                    >
                      {p.name}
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

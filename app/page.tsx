"use client";

import { useEffect, useState } from "react";
import { Loading, ErrorView } from "@/components/States";
import { StatCard, QuickLink } from "@/components/Cards";
import { getJson } from "@/lib/client";
import type { Stats } from "@/lib/types";

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [dbOk, setDbOk] = useState<boolean | null>(null);

  useEffect(() => {
    getJson<Stats>("/api/stats").then(setStats).catch((e) => setErr(e.message));
    getJson<{ status: string }>("/api/health")
      .then((h) => setDbOk(h.status === "ok"))
      .catch(() => setDbOk(false));
  }, []);

  return (
    <main>
      <div className="max-w-6xl mx-auto p-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-2xl font-bold">Developer Skill &amp; Project Recommendation Graph</h1>
            <p className="text-slate-500 text-sm">
              Explore how developers, skills, and projects connect.
            </p>
          </div>
          <span
            className={`text-xs px-3 py-1 rounded-full ${
              dbOk === null
                ? "bg-slate-100 text-slate-500"
                : dbOk
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {dbOk === null ? "Checking database…" : dbOk ? "Database connected" : "Database unavailable"}
          </span>
        </div>

        {err && <div className="mt-4"><ErrorView message={err} /></div>}
        {!err && !stats && <Loading />}

        {stats && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <StatCard label="Developers" value={stats.developers} href="/developers" />
              <StatCard label="Projects" value={stats.projects} href="/projects" />
              <StatCard label="Skills" value={stats.skills} href="/skills" />
              <StatCard label="Relationships" value={stats.relationships} href="/graph" />
            </div>

            <div className="mt-6 grid md:grid-cols-3 gap-4">
              <QuickLink href="/developers" title="Developer Explorer" description="Search developers and see their skills, projects, and co-workers." />
              <QuickLink href="/projects" title="Project Explorer" description="Find projects and the skills and team they need." />
              <QuickLink href="/skills" title="Skill Explorer" description="See who has a skill and which projects need it." />
              <QuickLink href="/recommend" title="Recommend Projects" description="Pick a developer to get project recommendations based on their skills." />
              <QuickLink href="/matching" title="Match Developers" description="Pick a project to rank developers by skill coverage." />
              <QuickLink href="/graph" title="Graph View" description="Visualize a developer, skill, or project and its connections." />
            </div>

            <p className="mt-6 text-sm text-slate-500">
              {stats.activeProjects} of {stats.projects} projects are currently active.
            </p>
          </>
        )}
      </div>
    </main>
  );
}

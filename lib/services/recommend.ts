import * as repo from "../repositories/recommend";

// Business logic layer for recommendation / matching.
// The heavy graph traversal happens in Cypher (reused from Phase 3);
// the service adds presentation-level rules on top of the raw results.

export async function recommendProjectsForDeveloper(id: string, limit = 10) {
  const list = await repo.recommendProjects(id, limit);
  // Only return projects that matched at least one skill (or related skill).
  return list.filter((p) => (p.matchScore ?? 0) > 0);
}

export async function matchDevelopersForProject(id: string) {
  const list = await repo.matchDevelopers(id);
  // Express coverage as a percentage for the UI.
  return list.map((d) => ({
    id: d.id,
    name: d.name,
    matched: d.matched,
    required: d.required,
    coveragePct: Math.round((d.coverage ?? 0) * 100),
  }));
}

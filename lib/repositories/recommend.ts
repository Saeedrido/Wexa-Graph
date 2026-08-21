import { withSession } from "../neo4j";
import { num } from "../convert";
import * as Q from "../queries/recommend";

export async function recommendProjects(id: string, limit: number) {
  return withSession(async (session) => {
    const res = await session.run(Q.RECOMMEND_PROJECTS, { id, limit });
    return res.records.map((r) => ({
      id: r.get("id"),
      name: r.get("name"),
      domain: r.get("domain"),
      matchScore: num(r.get("matchScore")),
    }));
  });
}

export async function matchDevelopers(id: string) {
  return withSession(async (session) => {
    const res = await session.run(Q.MATCH_DEVELOPERS, { id });
    return res.records.map((r) => ({
      id: r.get("id"),
      name: r.get("name"),
      matched: num(r.get("matched")),
      required: num(r.get("required")),
      coverage: num(r.get("coverage")),
    }));
  });
}

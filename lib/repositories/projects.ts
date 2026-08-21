import { withSession } from "../neo4j";
import { num } from "../convert";
import * as Q from "../queries/projects";

export async function listProjects(search?: string, domain?: string, limit = 50) {
  return withSession(async (session) => {
    const res = await session.run(Q.LIST_PROJECTS, {
      search: search ?? null,
      domain: domain ?? null,
      limit,
    });
    return res.records.map((r) => ({
      id: r.get("id"),
      name: r.get("name"),
      status: r.get("status"),
      domain: r.get("domain"),
      description: r.get("description"),
    }));
  });
}

export async function getProjectDetail(id: string) {
  return withSession(async (session) => {
    const base = await session.run(Q.GET_PROJECT, { id });
    if (base.records.length === 0) return null;
    const node = base.records[0].get("p").properties;

    const skills = await session.run(Q.PROJECT_REQUIRED_SKILLS, { id });
    const team = await session.run(Q.PROJECT_TEAM, { id });

    return {
      id: node.id,
      name: node.name,
      description: node.description,
      status: node.status,
      domain: node.domain,
      requiredSkills: skills.records.map((r) => ({
        name: r.get("name"),
        category: r.get("category"),
        importance: num(r.get("importance")),
      })),
      team: team.records.map((r) => ({ id: r.get("id"), name: r.get("name"), role: r.get("role") })),
    };
  });
}

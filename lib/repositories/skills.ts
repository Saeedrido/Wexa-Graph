import { withSession } from "../neo4j";
import { num } from "../convert";
import * as Q from "../queries/skills";

export async function listSkills(search?: string, category?: string, limit = 50) {
  return withSession(async (session) => {
    const res = await session.run(Q.LIST_SKILLS, {
      search: search ?? null,
      category: category ?? null,
      limit,
    });
    return res.records.map((r) => ({
      id: r.get("id"),
      name: r.get("name"),
      category: r.get("category"),
    }));
  });
}

export async function getSkillDetail(id: string) {
  return withSession(async (session) => {
    const base = await session.run(Q.GET_SKILL, { id });
    if (base.records.length === 0) return null;
    const node = base.records[0].get("s").properties;

    const devs = await session.run(Q.SKILL_DEVELOPERS, { id });
    const related = await session.run(Q.SKILL_RELATED, { id });
    const projects = await session.run(Q.SKILL_PROJECTS, { id });

    return {
      id: node.id,
      name: node.name,
      category: node.category,
      developers: devs.records.map((r) => ({ id: r.get("id"), name: r.get("name"), level: num(r.get("level")) })),
      relatedSkills: related.records.map((r) => ({
        id: r.get("id"),
        name: r.get("name"),
        category: r.get("category"),
      })),
      projects: projects.records.map((r) => ({ id: r.get("id"), name: r.get("name") })),
    };
  });
}

import { withSession } from "../neo4j";
import { num } from "../convert";
import * as Q from "../queries/developers";

export async function listDevelopers(search?: string, limit = 50) {
  return withSession(async (session) => {
    const res = await session.run(Q.LIST_DEVELOPERS, { search: search ?? null, limit });
    return res.records.map((r) => ({
      id: r.get("id"),
      name: r.get("name"),
      title: r.get("title"),
      location: r.get("location"),
      yearsExperience: num(r.get("yearsExperience")),
    }));
  });
}

export async function getDeveloperDetail(id: string) {
  return withSession(async (session) => {
    const base = await session.run(Q.GET_DEVELOPER, { id });
    if (base.records.length === 0) return null;
    const node = base.records[0].get("d").properties;

    const skills = await session.run(Q.DEVELOPER_SKILLS, { id });
    const projects = await session.run(Q.DEVELOPER_PROJECTS, { id });
    const coworkers = await session.run(Q.DEVELOPER_COWORKERS, { id });

    return {
      id: node.id,
      name: node.name,
      email: node.email,
      title: node.title,
      location: node.location,
      yearsExperience: num(node.yearsExperience),
      skills: skills.records.map((r) => ({
        name: r.get("name"),
        category: r.get("category"),
        level: num(r.get("level")),
      })),
      projects: projects.records.map((r) => ({
        id: r.get("id"),
        name: r.get("name"),
        role: r.get("role"),
        status: r.get("status"),
      })),
      coWorkers: coworkers.records.map((r) => ({ id: r.get("id"), name: r.get("name") })),
    };
  });
}

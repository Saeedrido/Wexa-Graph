import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withSession } from "./db.mjs";

// This script verifies the data-access layer against live CognoDB WITHOUT a TS
// runtime (tsx + esbuild are broken in this WSL env, and Next isn't installed).
// It loads the REAL Cypher strings from lib/queries/*.ts (no copy), then runs the
// same driver + mapping + service rules the repositories/services use.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function loadQueries(rel) {
  const src = fs
    .readFileSync(path.join(ROOT, rel), "utf8")
    .replace(/export const (\w+)/g, "globalThis.__Q = globalThis.__Q || {}; globalThis.__Q.$1");
  new Function(src)();
  return globalThis.__Q;
}

const Q = {
  developers: loadQueries("lib/queries/developers.ts"),
  projects: loadQueries("lib/queries/projects.ts"),
  skills: loadQueries("lib/queries/skills.ts"),
  recommend: loadQueries("lib/queries/recommend.ts"),
  graph: loadQueries("lib/queries/graph.ts"),
};

function num(v) {
  if (v == null) return null;
  if (v && typeof v.toNumber === "function") return v.toNumber();
  return Number(v);
}

async function main() {
  // Resolve real ids from seed natural keys (NOT credentials).
  const ids = await withSession(async (s) => {
    const d = await s.run("MATCH (n:Developer {email:$e}) RETURN n.id AS id", { e: "ada@dev.io" });
    const p = await s.run("MATCH (n:Project {name:$nm}) RETURN n.id AS id", { nm: "Fraud Radar" });
    const sk = await s.run("MATCH (n:Skill {name:$nm}) RETURN n.id AS id", { nm: "Python" });
    return {
      developerId: d.records[0].get("id"),
      projectId: p.records[0].get("id"),
      skillId: sk.records[0].get("id"),
    };
  });
  console.log("Resolved ids:", ids);

  // ---- developers list + detail (repository mapping) ----
  const devList = await withSession(async (s) => {
    const r = await s.run(Q.developers.LIST_DEVELOPERS, { search: null, limit: 50 });
    return r.records.map((x) => ({ id: x.get("id"), name: x.get("name"), title: x.get("title") }));
  });
  console.log(`\n[developers] list count=${devList.length}; first=${devList[0].name}`);

  const devDetail = await withSession(async (s) => {
    const base = await s.run(Q.developers.GET_DEVELOPER, { id: ids.developerId });
    const node = base.records[0].get("d").properties;
    const skills = await s.run(Q.developers.DEVELOPER_SKILLS, { id: ids.developerId });
    const projects = await s.run(Q.developers.DEVELOPER_PROJECTS, { id: ids.developerId });
    const cw = await s.run(Q.developers.DEVELOPER_COWORKERS, { id: ids.developerId });
    return {
      name: node.name,
      skills: skills.records.map((x) => `${x.get("name")}(${num(x.get("level"))})`),
      projects: projects.records.map((x) => x.get("name")),
      coWorkers: cw.records.map((x) => x.get("name")),
    };
  });
  console.log("[developers] detail:", JSON.stringify(devDetail));

  // ---- project detail ----
  const projDetail = await withSession(async (s) => {
    const base = await s.run(Q.projects.GET_PROJECT, { id: ids.projectId });
    const node = base.records[0].get("p").properties;
    const skills = await s.run(Q.projects.PROJECT_REQUIRED_SKILLS, { id: ids.projectId });
    const team = await s.run(Q.projects.PROJECT_TEAM, { id: ids.projectId });
    return {
      name: node.name,
      requiredSkills: skills.records.map((x) => `${x.get("name")}(imp ${num(x.get("importance"))})`),
      team: team.records.map((x) => x.get("name")),
    };
  });
  console.log("[projects] detail:", JSON.stringify(projDetail));

  // ---- skill detail ----
  const skillDetail = await withSession(async (s) => {
    const devs = await s.run(Q.skills.SKILL_DEVELOPERS, { id: ids.skillId });
    const related = await s.run(Q.skills.SKILL_RELATED, { id: ids.skillId });
    const projects = await s.run(Q.skills.SKILL_PROJECTS, { id: ids.skillId });
    return {
      developers: devs.records.length,
      related: related.records.map((x) => x.get("name")),
      projects: projects.records.map((x) => x.get("name")),
    };
  });
  console.log("[skills] detail:", JSON.stringify(skillDetail));

  // ---- recommendation (service rule: keep matchScore > 0) ----
  const rec = await withSession(async (s) => {
    const r = await s.run(Q.recommend.RECOMMEND_PROJECTS, { id: ids.developerId, limit: 10 });
    return r.records.map((x) => ({ name: x.get("name"), matchScore: num(x.get("matchScore")) }));
  });
  const recFiltered = rec.filter((x) => (x.matchScore ?? 0) > 0);
  console.log("[recommend] projects (filtered):", JSON.stringify(recFiltered));

  // ---- matching (service rule: coveragePct) ----
  const match = await withSession(async (s) => {
    const r = await s.run(Q.recommend.MATCH_DEVELOPERS, { id: ids.projectId });
    return r.records.map((x) => ({
      name: x.get("name"),
      matched: num(x.get("matched")),
      required: num(x.get("required")),
      coveragePct: Math.round((num(x.get("coverage")) ?? 0) * 100),
    }));
  });
  console.log("[matching] developers:", JSON.stringify(match.slice(0, 3)));

  // ---- neighborhood (graph explorer) ----
  const nb = await withSession(async (s) => {
    const r = await s.run(Q.graph.NEIGHBORHOOD, { id: ids.developerId });
    const node = r.records[0].get("start");
    const neighbors = r.records[0].get("neighbors").filter((n) => n.id != null);
    return { node: node.properties.name, degree: neighbors.length };
  });
  console.log("[graph] neighborhood degree:", JSON.stringify(nb));

  console.log("\nTEST-REPOS: ok");
  process.exit(0);
}

main().catch((e) => {
  console.error("TEST-REPOS: error");
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

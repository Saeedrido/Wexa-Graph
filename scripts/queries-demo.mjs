import { getDriver, withSession } from "./db.mjs";

// Demonstrates the core parameterized Cypher queries against live CognoDB.
// All queries use $parameters — never string-concatenated input.
// Sample keys below are seed data values (a developer email + a project name),
// NOT credentials.

const developerEmail = "ada@dev.io"; // sample developer from seed
const projectName = "Fraud Radar"; // sample project from seed

const queries = [
  {
    title: "1) Basic node lookup — find a developer by unique key",
    cypher: "MATCH (d:Developer {email:$email}) RETURN d.name AS name, d.title AS title, d.location AS location",
    params: { email: developerEmail },
  },
  {
    title: "2) Relationship traversal — a developer's skills (1 hop)",
    cypher:
      "MATCH (d:Developer {email:$email})-[r:HAS_SKILL]->(s:Skill) RETURN s.name AS skill, r.level AS level ORDER BY r.level DESC",
    params: { email: developerEmail },
  },
  {
    title: "3) Multi-hop traversal (>=2 hops) — developer -> skill -> related skill -> project",
    cypher:
      "MATCH (d:Developer {email:$email})-[:HAS_SKILL]->(:Skill)-[:RELATED_TO*1..2]->(rel:Skill)<-[:REQUIRES_SKILL]-(p:Project) RETURN DISTINCT p.name AS project, rel.name AS relatedSkill",
    params: { email: developerEmail },
  },
  {
    title: "4) Graph-useful: recommend projects by skills + RELATED skills (multi-hop, single pattern)",
    cypher:
      `MATCH (d:Developer {email:$email})-[:HAS_SKILL]->(s:Skill)
       OPTIONAL MATCH (s)-[:RELATED_TO*0..2]->(rs:Skill)<-[:REQUIRES_SKILL]-(p:Project)
       WITH p, count(DISTINCT rs) AS matchedSkills
       WHERE p IS NOT NULL
       RETURN p.name AS project, matchedSkills AS matchScore
       ORDER BY matchScore DESC LIMIT 5`,
    params: { email: developerEmail },
  },
  {
    title: "5) Matching: best developers for a project (required-skill coverage)",
    cypher:
      `MATCH (p:Project {name:$name})-[:REQUIRES_SKILL]->(req:Skill)<-[:HAS_SKILL]-(dev:Developer)
       WITH p, dev, count(DISTINCT req) AS have
       MATCH (p)-[:REQUIRES_SKILL]->(all:Skill)
       WITH p, dev, have, count(DISTINCT all) AS total
       RETURN dev.name AS developer, have AS matched, total AS required,
              toFloat(have)/total AS coverage
       ORDER BY coverage DESC`,
    params: { name: projectName },
  },
  {
    title: "6) Ego network (2 hops) — co-workers and the projects they worked on",
    cypher:
      "MATCH (d:Developer {email:$email})-[:WORKED_WITH]-(peer)-[:WORKED_ON]->(proj:Project) RETURN peer.name AS coWorker, proj.name AS project",
    params: { email: developerEmail },
  },
];

async function main() {
  const driver = getDriver();
  try {
    await withSession(async (session) => {
      for (const q of queries) {
        console.log("\n=== " + q.title + " ===");
        const res = await session.run(q.cypher, q.params);
        if (res.records.length === 0) {
          console.log("  (no results)");
          continue;
        }
        for (const rec of res.records) {
          const row = rec.keys.map((k) => `${k}=${rec.get(k)}`).join(",  ");
          console.log("  " + row);
        }
      }
    });
    console.log("\nQUERIES: ok");
    process.exit(0);
  } catch (err) {
    console.error("QUERIES: error");
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  } finally {
    await driver.close();
  }
}

main();

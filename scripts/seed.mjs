import { randomUUID } from "node:crypto";
import { getDriver, withSession } from "./db.mjs";

// ---------------------------------------------------------------------------
// Seed data (realistic but small — fits CognoDB free tier).
// Every write uses MERGE on a natural unique key, so re-running is safe.
// ---------------------------------------------------------------------------

const developers = [
  { email: "ada@dev.io", name: "Ada Lovelace", title: "Backend Engineer", location: "Lagos", yearsExperience: 6 },
  { email: "alan@dev.io", name: "Alan Turing", title: "ML Engineer", location: "London", yearsExperience: 8 },
  { email: "grace@dev.io", name: "Grace Hopper", title: "Data Engineer", location: "New York", yearsExperience: 10 },
  { email: "linus@dev.io", name: "Linus Torvalds", title: "Systems Engineer", location: "Helsinki", yearsExperience: 15 },
  { email: "margaret@dev.io", name: "Margaret Hamilton", title: "Software Architect", location: "Boston", yearsExperience: 12 },
  { email: "dennis@dev.io", name: "Dennis Ritchie", title: "Systems Programmer", location: "Berkeley", yearsExperience: 14 },
  { email: "katherine@dev.io", name: "Katherine Johnson", title: "Data Scientist", location: "Hampton", yearsExperience: 9 },
  { email: "tim@dev.io", name: "Tim Berners-Lee", title: "Frontend Engineer", location: "London", yearsExperience: 11 },
  { email: "barbara@dev.io", name: "Barbara Liskov", title: "Distributed Systems Engineer", location: "Cambridge", yearsExperience: 13 },
  { email: "guido@dev.io", name: "Guido van Rossum", title: "Python Core Dev", location: "Amsterdam", yearsExperience: 16 },
];

const skills = [
  { name: "JavaScript", category: "Frontend" },
  { name: "TypeScript", category: "Frontend" },
  { name: "React", category: "Frontend" },
  { name: "CSS", category: "Frontend" },
  { name: "Node.js", category: "Backend" },
  { name: "Python", category: "Backend" },
  { name: "Go", category: "Backend" },
  { name: "C", category: "Backend" },
  { name: "GraphQL", category: "Backend" },
  { name: "SQL", category: "Data" },
  { name: "Machine Learning", category: "Data" },
  { name: "Data Engineering", category: "Data" },
  { name: "Docker", category: "DevOps" },
  { name: "Kubernetes", category: "DevOps" },
  { name: "Neo4j", category: "Database" },
  { name: "Distributed Systems", category: "Backend" },
];

const projects = [
  { name: "Atlas Analytics Platform", description: "Real-time analytics dashboard", status: "active", domain: "Data" },
  { name: "Nimbus Deploy", description: "CI/CD and container orchestration", status: "active", domain: "DevOps" },
  { name: "Civic Graph", description: "Knowledge graph of public services", status: "completed", domain: "Graph" },
  { name: "Shopfront Mobile", description: "E-commerce mobile app", status: "active", domain: "Frontend" },
  { name: "Fraud Radar", description: "ML fraud detection service", status: "active", domain: "ML" },
  { name: "Open Ledger", description: "Distributed transaction log", status: "completed", domain: "Backend" },
  { name: "Learn Loop", description: "Adaptive learning platform", status: "active", domain: "Education" },
  { name: "Edge Cache", description: "CDN edge caching service", status: "active", domain: "Infrastructure" },
];

// [developerEmail, skillName, level 1-5]
const hasSkill = [
  ["ada@dev.io", "Node.js", 5], ["ada@dev.io", "TypeScript", 4], ["ada@dev.io", "SQL", 3],
  ["alan@dev.io", "Python", 5], ["alan@dev.io", "Machine Learning", 5], ["alan@dev.io", "SQL", 4],
  ["grace@dev.io", "Python", 4], ["grace@dev.io", "Data Engineering", 5], ["grace@dev.io", "SQL", 5],
  ["linus@dev.io", "Go", 5], ["linus@dev.io", "Distributed Systems", 5], ["linus@dev.io", "C", 4],
  ["margaret@dev.io", "Distributed Systems", 4], ["margaret@dev.io", "Go", 3], ["margaret@dev.io", "Python", 4],
  ["dennis@dev.io", "Go", 4], ["dennis@dev.io", "Distributed Systems", 5], ["dennis@dev.io", "SQL", 3],
  ["katherine@dev.io", "Python", 5], ["katherine@dev.io", "Machine Learning", 4], ["katherine@dev.io", "SQL", 4],
  ["tim@dev.io", "JavaScript", 5], ["tim@dev.io", "React", 5], ["tim@dev.io", "CSS", 4], ["tim@dev.io", "TypeScript", 4],
  ["barbara@dev.io", "Distributed Systems", 5], ["barbara@dev.io", "Go", 4], ["barbara@dev.io", "Python", 3],
  ["guido@dev.io", "Python", 5], ["guido@dev.io", "Data Engineering", 3], ["guido@dev.io", "SQL", 4],
];

// [projectName, skillName, importance 1-5]
const requiresSkill = [
  ["Atlas Analytics Platform", "SQL", 5], ["Atlas Analytics Platform", "Data Engineering", 4], ["Atlas Analytics Platform", "Python", 4],
  ["Nimbus Deploy", "Docker", 5], ["Nimbus Deploy", "Kubernetes", 5], ["Nimbus Deploy", "Go", 3],
  ["Civic Graph", "Neo4j", 5], ["Civic Graph", "GraphQL", 3], ["Civic Graph", "Python", 3],
  ["Shopfront Mobile", "React", 5], ["Shopfront Mobile", "JavaScript", 4], ["Shopfront Mobile", "CSS", 4], ["Shopfront Mobile", "TypeScript", 4],
  ["Fraud Radar", "Machine Learning", 5], ["Fraud Radar", "Python", 5], ["Fraud Radar", "SQL", 3],
  ["Open Ledger", "Distributed Systems", 5], ["Open Ledger", "Go", 4], ["Open Ledger", "Neo4j", 3],
  ["Learn Loop", "React", 4], ["Learn Loop", "Python", 3], ["Learn Loop", "Machine Learning", 3],
  ["Edge Cache", "Go", 4], ["Edge Cache", "Distributed Systems", 4], ["Edge Cache", "Docker", 3],
];

// [skillA, skillB] undirected-ish related skills
const relatedTo = [
  ["JavaScript", "TypeScript"], ["JavaScript", "React"], ["TypeScript", "React"],
  ["React", "CSS"], ["Node.js", "JavaScript"], ["Node.js", "GraphQL"],
  ["Python", "Machine Learning"], ["Python", "Data Engineering"], ["Python", "SQL"],
  ["Machine Learning", "SQL"], ["Data Engineering", "SQL"], ["SQL", "Neo4j"],
  ["Go", "Distributed Systems"], ["Distributed Systems", "Neo4j"], ["Docker", "Kubernetes"],
  ["GraphQL", "Neo4j"],
];

// [developerEmail, projectName, role]
const workedOn = [
  ["ada@dev.io", "Atlas Analytics Platform", "Backend Lead"],
  ["grace@dev.io", "Atlas Analytics Platform", "Data Engineer"],
  ["katherine@dev.io", "Fraud Radar", "ML Engineer"],
  ["alan@dev.io", "Fraud Radar", "ML Lead"],
  ["tim@dev.io", "Shopfront Mobile", "Frontend Lead"],
  ["tim@dev.io", "Learn Loop", "Frontend Engineer"],
  ["linus@dev.io", "Nimbus Deploy", "Infra Lead"],
  ["barbara@dev.io", "Open Ledger", "Systems Architect"],
  ["dennis@dev.io", "Open Ledger", "Core Engineer"],
  ["guido@dev.io", "Civic Graph", "Backend Engineer"],
  ["margaret@dev.io", "Open Ledger", "Architect"],
  ["linus@dev.io", "Edge Cache", "Systems Engineer"],
  ["barbara@dev.io", "Edge Cache", "Distributed Systems Lead"],
];

// ---------------------------------------------------------------------------
// Schema: constraints (uniqueness = idempotent MERGE keys) + indexes (fast lookup)
// ---------------------------------------------------------------------------
async function ensureSchema(session) {
  const statements = [
    "CREATE CONSTRAINT developer_email_unique IF NOT EXISTS FOR (d:Developer) REQUIRE d.email IS UNIQUE",
    "CREATE CONSTRAINT skill_name_unique IF NOT EXISTS FOR (s:Skill) REQUIRE s.name IS UNIQUE",
    "CREATE CONSTRAINT project_name_unique IF NOT EXISTS FOR (p:Project) REQUIRE p.name IS UNIQUE",
    "CREATE INDEX developer_name_idx IF NOT EXISTS FOR (d:Developer) ON (d.name)",
    "CREATE INDEX skill_category_idx IF NOT EXISTS FOR (s:Skill) ON (s.category)",
    "CREATE INDEX project_domain_idx IF NOT EXISTS FOR (p:Project) ON (p.domain)",
  ];
  for (const cypher of statements) {
    await session.run(cypher);
  }
}

// ---------------------------------------------------------------------------
// Seed nodes + relationships (all parameterized; MERGE => safe to re-run)
// ---------------------------------------------------------------------------
async function seedData(session) {
  for (const d of developers) {
    await session.run(
      `MERGE (d:Developer {email:$email})
       ON CREATE SET d.id=$id, d.name=$name, d.title=$title, d.location=$location, d.yearsExperience=$yearsExperience
       ON MATCH SET d.name=$name, d.title=$title, d.location=$location, d.yearsExperience=$yearsExperience`,
      { id: randomUUID(), ...d },
    );
  }
  for (const s of skills) {
    await session.run(
      `MERGE (s:Skill {name:$name})
       ON CREATE SET s.id=$id, s.category=$category
       ON MATCH SET s.category=$category`,
      { id: randomUUID(), ...s },
    );
  }
  for (const p of projects) {
    await session.run(
      `MERGE (p:Project {name:$name})
       ON CREATE SET p.id=$id, p.description=$description, p.status=$status, p.domain=$domain
       ON MATCH SET p.description=$description, p.status=$status, p.domain=$domain`,
      { id: randomUUID(), ...p },
    );
  }
  for (const [email, skill, level] of hasSkill) {
    await session.run(
      `MATCH (d:Developer {email:$email}), (s:Skill {name:$skill})
       MERGE (d)-[r:HAS_SKILL]->(s)
       ON CREATE SET r.level=$level
       ON MATCH SET r.level=$level`,
      { email, skill, level },
    );
  }
  for (const [name, skill, importance] of requiresSkill) {
    await session.run(
      `MATCH (p:Project {name:$name}), (s:Skill {name:$skill})
       MERGE (p)-[r:REQUIRES_SKILL]->(s)
       ON CREATE SET r.importance=$importance
       ON MATCH SET r.importance=$importance`,
      { name, skill, importance },
    );
  }
  for (const [a, b] of relatedTo) {
    await session.run(
      `MATCH (s1:Skill {name:$a}), (s2:Skill {name:$b})
       MERGE (s1)-[:RELATED_TO]->(s2)`,
      { a, b },
    );
  }
  for (const [email, name, role] of workedOn) {
    await session.run(
      `MATCH (d:Developer {email:$email}), (p:Project {name:$name})
       MERGE (d)-[r:WORKED_ON]->(p)
       ON CREATE SET r.role=$role
       ON MATCH SET r.role=$role`,
      { email, name, role },
    );
  }
  // Derive co-worker relationships from shared projects (idempotent via MERGE).
  await session.run(
    `MATCH (a:Developer)-[:WORKED_ON]->(:Project)<-[:WORKED_ON]-(b:Developer)
     WHERE a <> b
     MERGE (a)-[:WORKED_WITH]->(b)`,
  );
}

async function printCounts(session) {
  const nodes = await session.run(
    "MATCH (n) RETURN labels(n)[0] AS label, count(*) AS c ORDER BY label",
  );
  const rels = await session.run(
    "MATCH ()-[r]->() RETURN type(r) AS type, count(*) AS c ORDER BY type",
  );
  console.log("Nodes:");
  for (const rec of nodes.records) console.log(`  ${rec.get("label")}: ${rec.get("c").toNumber()}`);
  console.log("Relationships:");
  for (const rec of rels.records) console.log(`  ${rec.get("type")}: ${rec.get("c").toNumber()}`);
}

async function main() {
  const driver = getDriver();
  try {
    await withSession(async (session) => {
      console.log("Ensuring schema (constraints + indexes)...");
      await ensureSchema(session);
      console.log("Seeding data (idempotent MERGE)...");
      await seedData(session);
      console.log("Graph summary:");
      await printCounts(session);
    });
    console.log("SEED: ok");
    process.exit(0);
  } catch (err) {
    console.error("SEED: error");
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  } finally {
    await driver.close();
  }
}

main();

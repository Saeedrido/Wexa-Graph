// Parameterized Cypher for recommendation / matching.
// These reuse the exact traversal patterns verified in Phase 3.

// Projects that need a developer's skills OR skills *related* to them (multi-hop).
export const RECOMMEND_PROJECTS = `
  MATCH (d:Developer {id:$id})-[:HAS_SKILL]->(s:Skill)
  OPTIONAL MATCH (s)-[:RELATED_TO*0..2]->(rs:Skill)<-[:REQUIRES_SKILL]-(p:Project)
  WITH p, count(DISTINCT rs) AS matchedSkills
  WHERE p IS NOT NULL
  RETURN p.id AS id, p.name AS name, p.domain AS domain, matchedSkills AS matchScore
  ORDER BY matchScore DESC
  LIMIT $limit
`;

// Developers ranked by how many of a project's required skills they have (coverage).
export const MATCH_DEVELOPERS = `
  MATCH (p:Project {id:$id})-[:REQUIRES_SKILL]->(req:Skill)<-[:HAS_SKILL]-(dev:Developer)
  WITH p, dev, count(DISTINCT req) AS have
  MATCH (p)-[:REQUIRES_SKILL]->(all:Skill)
  WITH p, dev, have, count(DISTINCT all) AS total
  RETURN dev.id AS id, dev.name AS name, have AS matched, total AS required,
         toFloat(have)/total AS coverage
  ORDER BY coverage DESC
`;

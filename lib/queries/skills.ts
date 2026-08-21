// Parameterized Cypher for Skill queries.

export const LIST_SKILLS = `
  MATCH (s:Skill)
  WHERE ($search IS NULL OR toLower(s.name) CONTAINS toLower($search))
    AND ($category IS NULL OR s.category = $category)
  RETURN s.id AS id, s.name AS name, s.category AS category
  ORDER BY s.name
  LIMIT $limit
`;

export const GET_SKILL = `MATCH (s:Skill {id:$id}) RETURN s`;

export const SKILL_DEVELOPERS = `
  MATCH (d:Developer)-[r:HAS_SKILL]->(s:Skill {id:$id})
  RETURN d.id AS id, d.name AS name, r.level AS level
  ORDER BY r.level DESC
`;

export const SKILL_RELATED = `
  MATCH (s:Skill {id:$id})-[:RELATED_TO]->(r:Skill)
  RETURN r.id AS id, r.name AS name, r.category AS category
  ORDER BY r.name
`;

export const SKILL_PROJECTS = `
  MATCH (p:Project)-[:REQUIRES_SKILL]->(s:Skill {id:$id})
  RETURN p.id AS id, p.name AS name
  ORDER BY p.name
`;

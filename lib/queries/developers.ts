// Parameterized Cypher for Developer queries.
// Every query uses $parameters — never string-concatenated user input.

export const LIST_DEVELOPERS = `
  MATCH (d:Developer)
  WHERE $search IS NULL OR toLower(d.name) CONTAINS toLower($search)
  RETURN d.id AS id, d.name AS name, d.title AS title, d.location AS location,
         d.yearsExperience AS yearsExperience
  ORDER BY d.name
  LIMIT $limit
`;

export const GET_DEVELOPER = `MATCH (d:Developer {id:$id}) RETURN d`;

export const DEVELOPER_SKILLS = `
  MATCH (d:Developer {id:$id})-[r:HAS_SKILL]->(s:Skill)
  RETURN s.name AS name, s.category AS category, r.level AS level
  ORDER BY r.level DESC
`;

export const DEVELOPER_PROJECTS = `
  MATCH (d:Developer {id:$id})-[w:WORKED_ON]->(p:Project)
  RETURN p.id AS id, p.name AS name, w.role AS role, p.status AS status
  ORDER BY p.name
`;

export const DEVELOPER_COWORKERS = `
  MATCH (d:Developer {id:$id})-[:WORKED_WITH]->(c:Developer)
  RETURN c.id AS id, c.name AS name
  ORDER BY c.name
`;

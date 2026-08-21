// Parameterized Cypher for Project queries.

export const LIST_PROJECTS = `
  MATCH (p:Project)
  WHERE ($search IS NULL OR toLower(p.name) CONTAINS toLower($search))
    AND ($domain IS NULL OR p.domain = $domain)
  RETURN p.id AS id, p.name AS name, p.status AS status, p.domain AS domain,
         p.description AS description
  ORDER BY p.name
  LIMIT $limit
`;

export const GET_PROJECT = `MATCH (p:Project {id:$id}) RETURN p`;

export const PROJECT_REQUIRED_SKILLS = `
  MATCH (p:Project {id:$id})-[r:REQUIRES_SKILL]->(s:Skill)
  RETURN s.name AS name, s.category AS category, r.importance AS importance
  ORDER BY r.importance DESC
`;

export const PROJECT_TEAM = `
  MATCH (p:Project {id:$id})<-[w:WORKED_ON]-(d:Developer)
  RETURN d.id AS id, d.name AS name, w.role AS role
  ORDER BY d.name
`;

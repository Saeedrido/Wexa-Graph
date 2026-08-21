// Parameterized Cypher for exploring a node's local neighbourhood (1 hop),
// used by the graph relationship explorer.
export const NEIGHBORHOOD = `
  MATCH (start {id:$id})
  OPTIONAL MATCH (start)-[r]-(neighbor)
  RETURN start,
    collect(DISTINCT {
      rel: type(r),
      dir: CASE WHEN startNode(r) = start THEN 'out' ELSE 'in' END,
      label: labels(neighbor)[0],
      id: neighbor.id,
      name: neighbor.name
    }) AS neighbors
`;

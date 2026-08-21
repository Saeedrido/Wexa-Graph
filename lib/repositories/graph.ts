import { withSession } from "../neo4j";
import * as Q from "../queries/graph";

export async function neighborhood(id: string) {
  return withSession(async (session) => {
    const res = await session.run(Q.NEIGHBORHOOD, { id });
    if (res.records.length === 0) return null;
    const node = res.records[0].get("start");
    const neighbors = res.records[0].get("neighbors") as Array<Record<string, unknown>>;

    return {
      node: { id: node.properties.id, name: node.properties.name, label: node.labels[0] },
      neighbors: neighbors
        .filter((n) => n.id != null)
        .map((n) => ({
          rel: n.rel,
          dir: n.dir,
          label: n.label,
          id: n.id,
          name: n.name,
        })),
    };
  });
}

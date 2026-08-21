// Convert a Neo4j Integer (or null) into a plain JS number.
// Neo4j returns integers as objects with .toNumber(); this normalises them.
export function num(v: unknown): number | null {
  if (v == null) return null;
  if (typeof (v as { toNumber?: () => number }).toNumber === "function") {
    return (v as { toNumber: () => number }).toNumber();
  }
  return Number(v);
}

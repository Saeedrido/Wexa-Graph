import { NextResponse } from "next/server";
import { withSession } from "@/lib/neo4j";
import { errorResponse } from "@/lib/api";
import { num } from "@/lib/convert";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const stats = await withSession(async (session) => {
      const dev = await session.run("MATCH (d:Developer) RETURN count(d) AS c");
      const proj = await session.run("MATCH (p:Project) RETURN count(p) AS c");
      const sk = await session.run("MATCH (s:Skill) RETURN count(s) AS c");
      const rel = await session.run("MATCH ()-[r]->() RETURN count(r) AS c");
      const active = await session.run("MATCH (p:Project {status:'active'}) RETURN count(p) AS c");
      const getCount = (res: { records: { get: (k: string) => unknown }[] }) =>
        num(res.records[0].get("c")) ?? 0;
      return {
        developers: getCount(dev),
        projects: getCount(proj),
        skills: getCount(sk),
        relationships: getCount(rel),
        activeProjects: getCount(active),
      };
    });
    return NextResponse.json(stats);
  } catch (err) {
    return errorResponse(err);
  }
}

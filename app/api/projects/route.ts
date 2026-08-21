import { NextResponse } from "next/server";
import { listProjects } from "@/lib/repositories/projects";
import { errorResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") ?? undefined;
    const domain = searchParams.get("domain") ?? undefined;
    if (search && search.length > 100) {
      return NextResponse.json({ error: "Search term too long." }, { status: 400 });
    }
    const data = await listProjects(search, domain);
    return NextResponse.json({ count: data.length, data });
  } catch (err) {
    return errorResponse(err);
  }
}

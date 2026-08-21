import { NextResponse } from "next/server";
import { listSkills } from "@/lib/repositories/skills";
import { errorResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") ?? undefined;
    const category = searchParams.get("category") ?? undefined;
    if (search && search.length > 100) {
      return NextResponse.json({ error: "Search term too long." }, { status: 400 });
    }
    const data = await listSkills(search, category);
    return NextResponse.json({ count: data.length, data });
  } catch (err) {
    return errorResponse(err);
  }
}

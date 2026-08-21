import { NextResponse } from "next/server";
import { listDevelopers } from "@/lib/repositories/developers";
import { errorResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") ?? undefined;
    if (search && search.length > 100) {
      return NextResponse.json({ error: "Search term too long." }, { status: 400 });
    }
    const data = await listDevelopers(search);
    return NextResponse.json({ count: data.length, data });
  } catch (err) {
    return errorResponse(err);
  }
}

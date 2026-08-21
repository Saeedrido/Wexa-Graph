import { NextResponse } from "next/server";
import { recommendProjectsForDeveloper } from "@/lib/services/recommend";
import { errorResponse, isValidUuid } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const developerId = searchParams.get("developerId");
    if (!developerId) {
      return NextResponse.json({ error: "Missing required parameter: developerId." }, { status: 400 });
    }
    if (!isValidUuid(developerId)) {
      return NextResponse.json({ error: "Invalid developerId." }, { status: 400 });
    }
    const data = await recommendProjectsForDeveloper(developerId);
    return NextResponse.json({ count: data.length, data });
  } catch (err) {
    return errorResponse(err);
  }
}

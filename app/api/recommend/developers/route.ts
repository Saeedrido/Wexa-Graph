import { NextResponse } from "next/server";
import { matchDevelopersForProject } from "@/lib/services/recommend";
import { errorResponse, isValidUuid } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    if (!projectId) {
      return NextResponse.json({ error: "Missing required parameter: projectId." }, { status: 400 });
    }
    if (!isValidUuid(projectId)) {
      return NextResponse.json({ error: "Invalid projectId." }, { status: 400 });
    }
    const data = await matchDevelopersForProject(projectId);
    return NextResponse.json({ count: data.length, data });
  } catch (err) {
    return errorResponse(err);
  }
}

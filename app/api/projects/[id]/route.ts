import { NextResponse } from "next/server";
import { getProjectDetail } from "@/lib/repositories/projects";
import { errorResponse, isValidUuid } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    if (!isValidUuid(params.id)) {
      return NextResponse.json({ error: "Invalid project id." }, { status: 400 });
    }
    const project = await getProjectDetail(params.id);
    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    return NextResponse.json(project);
  } catch (err) {
    return errorResponse(err);
  }
}

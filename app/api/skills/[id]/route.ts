import { NextResponse } from "next/server";
import { getSkillDetail } from "@/lib/repositories/skills";
import { errorResponse, isValidUuid } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    if (!isValidUuid(params.id)) {
      return NextResponse.json({ error: "Invalid skill id." }, { status: 400 });
    }
    const skill = await getSkillDetail(params.id);
    if (!skill) {
      return NextResponse.json({ error: "Skill not found." }, { status: 404 });
    }
    return NextResponse.json(skill);
  } catch (err) {
    return errorResponse(err);
  }
}

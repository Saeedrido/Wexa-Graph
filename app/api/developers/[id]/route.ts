import { NextResponse } from "next/server";
import { getDeveloperDetail } from "@/lib/repositories/developers";
import { errorResponse, isValidUuid } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    if (!isValidUuid(params.id)) {
      return NextResponse.json({ error: "Invalid developer id." }, { status: 400 });
    }
    const developer = await getDeveloperDetail(params.id);
    if (!developer) {
      return NextResponse.json({ error: "Developer not found." }, { status: 404 });
    }
    return NextResponse.json(developer);
  } catch (err) {
    return errorResponse(err);
  }
}

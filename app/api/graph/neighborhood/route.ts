import { NextResponse } from "next/server";
import { neighborhood } from "@/lib/repositories/graph";
import { errorResponse, isValidUuid } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing required parameter: id." }, { status: 400 });
    }
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: "Invalid id." }, { status: 400 });
    }
    const data = await neighborhood(id);
    if (!data) {
      return NextResponse.json({ error: "Node not found." }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}

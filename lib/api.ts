import { NextResponse } from "next/server";
import { ENV_MISSING } from "./neo4j";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string): boolean {
  return UUID_RE.test(id);
}

// Centralised, safe error handling for every API route.
// It classifies the raw driver/repository error into a friendly message and
// HTTP status, and NEVER echoes the URI, username, or password.
export function errorResponse(err: unknown): NextResponse {
  const raw = err instanceof Error ? err.message : "Unknown error";

  if (raw === ENV_MISSING) {
    return NextResponse.json(
      { error: "Database not configured. Set COGNODB_URI, COGNODB_USERNAME and COGNODB_PASSWORD." },
      { status: 500 },
    );
  }
  if (/auth|unauthorized|credentials|password/i.test(raw)) {
    return NextResponse.json({ error: "Database authentication failed." }, { status: 503 });
  }
  if (/getaddrinfo|ENOTFOUND|ECONNREFUSED|timed out|connect|socket/i.test(raw)) {
    return NextResponse.json({ error: "Cannot reach the graph database. Check connectivity." }, { status: 503 });
  }
  // Fallback: do not leak raw driver text.
  return NextResponse.json(
    { error: "An unexpected error occurred. Please try again later." },
    { status: 500 },
  );
}

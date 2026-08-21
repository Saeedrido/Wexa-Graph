import { NextResponse } from "next/server";
import { ENV_MISSING, getDriver, verifyConnectivity } from "@/lib/neo4j";

// Force this route to run at request time (never statically cached),
// because the database availability can change between requests.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    getDriver(); // throws ENV_MISSING if credentials are not configured
    await verifyConnectivity();
    return NextResponse.json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Unknown error";

    // Map raw driver errors to safe, user-friendly messages.
    // We intentionally do NOT return the original error text to the client,
    // because it can contain the URI/password hints.
    let httpStatus = 503;
    let message = "Could not connect to the graph database. Please try again later.";

    if (raw === ENV_MISSING) {
      httpStatus = 500;
      message =
        "Database is not configured. Set COGNODB_URI, COGNODB_USERNAME and COGNODB_PASSWORD.";
    } else if (/auth|unauthorized|credentials|password/i.test(raw)) {
      message = "Authentication failed. Check your CognoDB username and password.";
    } else if (/getaddrinfo|ENOTFOUND|ECONNREFUSED|timed out|connect|socket/i.test(raw)) {
      message = "Cannot reach CognoDB. Check COGNODB_URI and your network connection.";
    }

    return NextResponse.json({ status: "error", message }, { status: httpStatus });
  }
}

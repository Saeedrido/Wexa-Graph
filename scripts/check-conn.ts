import { ENV_MISSING, getDriver, verifyConnectivity, withSession } from "../lib/neo4j";

// Standalone connectivity / health check.
// Run with:  set -a; source .env; set +a; ./node_modules/.bin/tsx scripts/check-conn.ts
// It proves the driver can reach CognoDB and run a Cypher query.
// It intentionally NEVER prints the URI or password — only safe status text.
async function main() {
  try {
    getDriver(); // throws ENV_MISSING if env vars are absent
    await verifyConnectivity();

    // Prove we can actually execute Cypher (a harmless ping; no user data yet).
    const ok = await withSession(async (session) => {
      const res = await session.run("RETURN 1 AS ok");
      return res.records[0].get("ok").toNumber();
    });

    console.log("HEALTH: ok");
    console.log("DATABASE: connected");
    console.log("QUERY: returned " + ok);
    console.log("NOTE: the seed script will reuse this exact driver to load data.");
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Unknown error";

    let msg = "Could not connect to CognoDB.";
    if (raw === ENV_MISSING) {
      msg = "Missing environment variables (COGNODB_URI / COGNODB_USERNAME / COGNODB_PASSWORD).";
    } else if (/auth|unauthorized|credentials|password/i.test(raw)) {
      msg = "Authentication failed. Check your CognoDB username and password.";
    } else if (/getaddrinfo|ENOTFOUND|ECONNREFUSED|timed out|connect|socket/i.test(raw)) {
      msg = "Cannot reach CognoDB. Check COGNODB_URI and your network connection.";
    }

    console.error("HEALTH: error");
    console.error("MESSAGE: " + msg);
    process.exit(1);
  }
}

main();

import neo4j from "neo4j-driver";

// Plain-Node verification script (no tsx needed). Uses the exact same
// official Neo4j driver + env vars the application and seed script use.
// Run:  set -a; source .env; set +a; node scripts/check-conn.mjs
// Never prints the URI or password — only safe status text.
const uri = process.env.COGNODB_URI;
const username = process.env.COGNODB_USERNAME;
const password = process.env.COGNODB_PASSWORD;

function fail(msg) {
  console.error("HEALTH: error");
  console.error("MESSAGE: " + msg);
  process.exit(1);
}

if (!uri || !username || !password) {
  fail("Missing environment variables (COGNODB_URI / COGNODB_USERNAME / COGNODB_PASSWORD).");
}

const driver = neo4j.driver(uri, neo4j.auth.basic(username, password), { connectionTimeout: 30000 });

try {
  await driver.verifyConnectivity();
  const res = await driver.session().run("RETURN 1 AS ok");
  const ok = res.records[0].get("ok").toNumber();
  console.log("HEALTH: ok");
  console.log("DATABASE: connected");
  console.log("QUERY: returned " + ok);
  console.log("NOTE: the seed script will reuse this exact driver to load data.");
} catch (err) {
  const raw = err instanceof Error ? err.message : "Unknown error";
  let msg = "Could not connect to CognoDB.";
  if (/auth|unauthorized|credentials|password/i.test(raw)) {
    msg = "Authentication failed. Check your CognoDB username and password.";
  } else if (/getaddrinfo|ENOTFOUND|ECONNREFUSED|timed out|connect|socket/i.test(raw)) {
    msg = "Cannot reach CognoDB. Check COGNODB_URI and your network connection.";
  }
  fail(msg);
} finally {
  await driver.close();
}

import neo4j from "neo4j-driver";

// Shared driver helper for standalone Node scripts (plain .mjs, run with `node`).
// The web app uses the equivalent TypeScript version in lib/neo4j.ts.
const uri = process.env.COGNODB_URI;
const username = process.env.COGNODB_USERNAME;
const password = process.env.COGNODB_PASSWORD;

export function getDriver() {
  if (!uri || !username || !password) {
    throw new Error("Missing CognoDB env vars (COGNODB_URI / COGNODB_USERNAME / COGNODB_PASSWORD).");
  }
  return neo4j.driver(uri, neo4j.auth.basic(username, password), { connectionTimeout: 30000 });
}

// Run work inside a session and always close it afterwards.
export async function withSession(work) {
  const driver = getDriver();
  const session = driver.session();
  try {
    return await work(session);
  } finally {
    await session.close();
  }
}

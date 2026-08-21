import neo4j, { Driver, Session } from "neo4j-driver";

const uri = process.env.COGNODB_URI;
const username = process.env.COGNODB_USERNAME;
const password = process.env.COGNODB_PASSWORD;

// A single driver instance is reused for the whole application lifetime.
// The driver manages a connection pool internally, so we create it once
// (lazily) instead of opening a new connection per request.
let driver: Driver | undefined;

// Special marker thrown when the required environment variables are absent,
// so the API layer can return a friendly "not configured" message
// (we never echo the real secret values to the client).
export const ENV_MISSING = "COGNODB_ENV_MISSING";

export function getDriver(): Driver {
  if (!uri || !username || !password) {
    throw new Error(ENV_MISSING);
  }
  if (!driver) {
    driver = neo4j.driver(
      uri,
      neo4j.auth.basic(username, password),
      { maxConnectionPoolSize: 10, connectionTimeout: 30000 },
    );
  }
  return driver;
}

// Lightweight check used by the /api/health endpoint and startup verification.
export async function verifyConnectivity(): Promise<void> {
  await getDriver().verifyConnectivity();
}

// Run a unit of work inside a session and guarantee the session is closed
// afterwards, even if the query throws. This avoids leaking connections.
export async function withSession<T>(
  work: (session: Session) => Promise<T>,
): Promise<T> {
  const session = getDriver().session();
  try {
    return await work(session);
  } finally {
    await session.close();
  }
}

// Used in tests / process shutdown to free the pool.
export async function closeDriver(): Promise<void> {
  if (driver) {
    await driver.close();
    driver = undefined;
  }
}

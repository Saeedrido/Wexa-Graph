# CognoDB Cloud Setup (for the Wexa take-home)

CognoDB is a managed, Neo4j-compatible graph database. It speaks the **Bolt** protocol
and understands **Cypher**, so the official Neo4j JavaScript driver connects unchanged.

## 1. Create a free instance
1. Go to https://cognodb.com and sign up.
2. Create a **free `c0` instance** (provisions in well under a minute).
3. Pick the region closest to you.

## 2. Copy your connection details
After the instance is ready you are given two things:

- **URI** — looks like `bolt+s://db-7f3a2c1e.databases.cognodb.cloud`
  This is your `COGNODB_URI`.
- **Password** — shown **exactly once**. Copy it immediately and store it safely.
  This is your `COGNODB_PASSWORD`.

The **username is always `cognodb`** (this is your `COGNODB_USERNAME`).

> The `bolt+s://` scheme means Bolt over TLS. CognoDB issues its own
> certificate authority; the Neo4j driver trusts it automatically.

## 3. Put the values in your environment
Copy `.env.example` to `.env` and fill in the three values:

```
COGNODB_URI=bolt+s://db-xxxx.databases.cognodb.cloud
COGNODB_USERNAME=cognodb
COGNODB_PASSWORD=the-password-shown-once
```

Never commit `.env`. It is already in `.gitignore`.

## 4. Verify the connection
Once the app is running, open `/api/health` (or the dashboard's status badge).
A green "connected" response means the driver reached CognoDB successfully.

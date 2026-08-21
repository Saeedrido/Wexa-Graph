# WexaGraph — Developer Skill & Project Recommendation Graph

> A full-stack demo that uses a **graph database (CognoDB, Neo4j-compatible)** to model and recommend relationships between **developers, their skills, and projects**. Built with **Next.js 14 (App Router) + TypeScript + Tailwind CSS** and a Cypher query layer.

---

## 1. Project overview and use case

Recruiting and team staffing are relationship problems: *which developers have the skills a project needs? which projects should a developer look at next? who has worked with whom?* These questions are awkward to answer with tables and joins, but natural with a graph.

WexaGraph stores three entity types — `Developer`, `Project`, `Skill` — and the edges between them (`HAS_SKILL`, `REQUIRES_SKILL`, `WORKED_ON`, `RELATED_TO`, `WORKED_WITH`). On top of that graph it delivers:

- **Explorers** for developers, projects, and skills (with search/filter).
- **Recommend Projects for a Developer** — projects whose required skills match the developer's skills *or skills related to them*.
- **Match Developers to a Project** — developers ranked by coverage of a project's required skills.
- **Graph Relationship Explorer** — visualise the 1-hop neighbourhood of any node.
- **Dashboard** — live stats and a database-connection health badge.

---

## 2. Why a graph database?

The data is **relationship-first**. The valuable queries are not "list all developers" but "which projects need the skills this developer has, including closely related skills?" and "who are this developer's co-workers?" — i.e. *traversals* over a network of connections.

A graph database stores **index-free adjacency**: each node directly references its relationships, so traversing a connection is O(1) per hop and the cost scales with the (small) subgraph you touch, not the (large) total table size. Cypher expresses these traversals declaratively with pattern matching and variable-length paths (`*0..2`), which is exactly what recommendation and co-worker queries need.

---

## 3. Graph data model

Three node labels and five relationship types:

| Node       | Key properties                                                        |
|------------|---------------------------------------------------------------------|
| `Developer`| `id`, `name`, `email`, `title`, `location`, `yearsExperience`       |
| `Project`  | `id`, `name`, `description`, `status` (`active`/`completed`), `domain` |
| `Skill`    | `id`, `name`, `category`                                            |

| Relationship              | Direction            | Properties            |
|---------------------------|----------------------|-----------------------|
| `HAS_SKILL`               | `Developer → Skill`  | `level` (1–5)         |
| `REQUIRES_SKILL`          | `Project → Skill`    | `importance` (1–5)    |
| `RELATED_TO`              | `Skill → Skill`      | — (undirected-ish)    |
| `WORKED_ON`               | `Developer → Project`| `role` (string)       |
| `WORKED_WITH`             | `Developer → Developer` | — (derived from shared projects) |

### ASCII diagram

```
                 ┌─────────────┐
                 │   Skill     │◄─── RELATED_TO ───► (other Skill)
                 │  (category) │
                 └─────┬───────┘
            HAS_SKILL │       ▲ REQUIRES_SKILL
              (level) │       │ (importance)
                       ▼       │
                 ┌─────────────┴─────────────┐
                 │                           │
            ┌────▼─────┐               ┌─────▼──────┐
            │ Developer│──WORKED_ON──► │  Project   │
            │          │   (role)      │ (domain,   │
            └────┬─────┘               │  status)   │
       WORKED_WITH │◄── shared project ┘            │
        (derived) │                                  │
            ┌─────▼─────┐                            │
            │ Developer │────────────────────────────┘
            └───────────┘
```

### Mermaid diagram

```mermaid
graph LR
  D1[Developer] -->|HAS_SKILL level| S1[Skill]
  D2[Developer] -->|HAS_SKILL level| S1
  S1 -->|RELATED_TO| S2[Skill]
  P[Project] -->|REQUIRES_SKILL importance| S1
  D1 -->|WORKED_ON role| P
  D2 -->|WORKED_ON role| P
  D1 -->|WORKED_WITH| D2
```

---

## 4. CognoDB setup instructions

CognoDB is a managed, **Neo4j-compatible** graph database. It speaks the **Bolt** protocol and understands **Cypher**, so the official Neo4j JavaScript driver connects unchanged.

1. Sign up at <https://cognodb.com> and create a free `c0` instance (provisions in under a minute).
2. Note the three connection values:
   - **URI** — e.g. `bolt+s://db-xxxx.databases.cognodb.cloud` → `COGNODB_URI`
   - **Username** — always `cognodb` → `COGNODB_USERNAME`
   - **Password** — shown **once** → `COGNODB_PASSWORD`
3. The `bolt+s://` scheme is Bolt over TLS; the Neo4j driver trusts CognoDB's CA automatically.

Full guide: see [`COGNODB_SETUP.md`](./COGNODB_SETUP.md).

---

## 5. Environment variable setup

Copy the example file and fill in your CognoDB values:

```bash
cp .env.example .env
```

`.env` (never committed):

```dotenv
COGNODB_URI=bolt+s://db-xxxx.databases.cognodb.cloud
COGNODB_USERNAME=cognodb
COGNODB_PASSWORD=the-password-shown-once
```

The web app reads these **only on the server** (in `lib/neo4j.ts`). They are never sent to the browser.

---

## 6. Installation and local development

Requires **Node 18+**.

```bash
npm install
cp .env.example .env      # then edit .env with your CognoDB credentials
npm run dev               # http://localhost:3000
```

Other scripts:

| Script             | Purpose                                            |
|--------------------|----------------------------------------------------|
| `npm run dev`      | Start the Next.js dev server                       |
| `npm run build`    | Production build (also runs type-check + lint)     |
| `npm run start`    | Serve the production build                         |
| `npm run lint`     | ESLint                                             |
| `npm run seed`     | Load demo data into CognoDB (idempotent)           |
| `npm run db:check` | Verify CognoDB connectivity                         |

---

## 7. Seed data instructions

The seed script (`scripts/seed.mjs`) creates a small, realistic graph: **10 developers, 15 skills, 8 projects**, plus `HAS_SKILL` (30), `REQUIRES_SKILL` (26), `RELATED_TO` (16), `WORKED_ON` (13) edges. `WORKED_WITH` is **derived** from shared projects.

```bash
npm run seed
```

It uses `MERGE` on natural unique keys (email / name), so it is **safe to run repeatedly**. It also creates uniqueness constraints and lookup indexes.

---

## 8. Main Cypher queries and what each demonstrates

All queries live in `lib/queries/*.ts` and are **fully parameterized** (no string-concatenated user input).

**List developers with search** — parameterized filtering:

```cypher
MATCH (d:Developer)
WHERE $search IS NULL OR toLower(d.name) CONTAINS toLower($search)
RETURN d.id AS id, d.name AS name, d.title AS title, d.location AS location,
       d.yearsExperience AS yearsExperience
ORDER BY d.name
LIMIT $limit
```

**Developer → skills / projects / co-workers** — traversing outgoing relationships:

```cypher
MATCH (d:Developer {id:$id})-[:HAS_SKILL]->(s:Skill)
RETURN s.name AS name, s.category AS category, r.level AS level
ORDER BY r.level DESC
```

**Project → required skills / team**:

```cypher
MATCH (p:Project {id:$id})-[r:REQUIRES_SKILL]->(s:Skill)
RETURN s.name AS name, s.category AS category, r.importance AS importance
ORDER BY r.importance DESC
```

**Skill → related skills** (1-hop `RELATED_TO`):

```cypher
MATCH (s:Skill {id:$id})-[:RELATED_TO]->(r:Skill)
RETURN r.id AS id, r.name AS name, r.category AS category
ORDER BY r.name
```

**Co-workers** — two developers sharing a project:

```cypher
MATCH (d:Developer {id:$id})-[:WORKED_WITH]->(c:Developer)
RETURN c.id AS id, c.name AS name
ORDER BY c.name
```

**Stats counts** — aggregation across the whole graph:

```cypher
MATCH (d:Developer) RETURN count(d) AS c
MATCH (p:Project {status:'active'}) RETURN count(p) AS c
```

---

## 9. Explanation of the multi-hop traversal

The headline query is **`RECOMMEND_PROJECTS`**, which finds projects for a developer based on skills they have *and* skills **related** to those (within 2 hops):

```cypher
MATCH (d:Developer {id:$id})-[:HAS_SKILL]->(s:Skill)
OPTIONAL MATCH (s)-[:RELATED_TO*0..2]->(rs:Skill)<-[:REQUIRES_SKILL]-(p:Project)
WITH p, count(DISTINCT rs) AS matchedSkills
WHERE p IS NOT NULL
RETURN p.id AS id, p.name AS name, p.domain AS domain, matchedSkills AS matchScore
ORDER BY matchScore DESC
LIMIT $limit
```

`[:RELATED_TO*0..2]` is a **variable-length path**: from a developer's skill, walk 0, 1, or 2 `RELATED_TO` relationships to reach *related* skills, then match projects that `REQUIRES_SKILL` those. With `count(DISTINCT rs)` as the score, a project scores higher the more (related) skills it needs. This is the **multi-hop traversal** — a transitive reachability question answered in a single declarative pattern.

`WORKED_WITH` is another multi-hop derivation in the seed:
```cypher
MATCH (a:Developer)-[:WORKED_ON]->(:Project)<-[:WORKED_ON]-(b:Developer)
WHERE a <> b
MERGE (a)-[:WORKED_WITH]->(b)
```

---

## 10. Why these graph queries are awkward in a relational database

1. **Transitive closure.** "Skills related within 2 hops" is a recursive reachability problem. In SQL you need a `WITH RECURSIVE` CTE (or a fixed number of self-joins); adding a 3rd hop means rewriting the query. In Cypher it is just `*0..3`.
2. **Co-workers via shared projects.** Graph: `(a)-[:WORKED_ON]->(:Project)<-[:WORKED_ON]-(b)`. SQL: a self-join through an associative `project_members` table — and you must remember to dedupe and exclude self.
3. **Recommendation scoring.** Counting distinct matched (related) skills is a single `count(DISTINCT ...)` over a traversed path. In SQL you'd join `developer_skills → skill_relations → project_skills` with careful `DISTINCT` and grouping, and changing the relation depth breaks the join chain.
4. **Arbitrary neighbourhood exploration** (`()-[]-()`). Graph: one pattern, any direction, any label. SQL: a `UNION` of several directional joins.
5. **Performance.** Neo4j uses index-free adjacency — traversal cost grows with the subgraph visited, not total table size. Relational joins scan/index the full tables involved.

---

## 11. Architecture overview

```mermaid
flowchart LR
  Browser[Browser / React Client] -->|fetch| API[Next.js API Routes app/api/*]
  API --> Repos[Repositories lib/repositories/*]
  Repos --> Queries[Parameterized Cypher lib/queries/*]
  Repos --> Svc[Services lib/services/*]
  Queries --> Driver[neo4j-driver]
  Driver -->|Bolt + Cypher| Cogno[(CognoDB)]
```

- **Client layer** (`components/*`, `lib/client.ts`): React components call our own API via `getJson()` — they never import the driver or secrets.
- **API layer** (`app/api/**/route.ts`): validate params (UUID regex), call repositories, return JSON; all errors go through `errorResponse()` which **never leaks the URI/password**.
- **Service layer** (`lib/services/recommend.ts`): presentation rules (filter `matchScore > 0`, compute `coveragePct`).
- **Repository layer** (`lib/repositories/*`): run Cypher via a shared, pooled driver and normalise Neo4j `Integer`s with `num()` (`lib/convert.ts`).
- **Query layer** (`lib/queries/*`): all Cypher strings, parameterized.
- **Connection** (`lib/neo4j.ts`): one lazily-created driver instance, `withSession()` guarantees sessions close; `verifyConnectivity()` powers `/api/health`.

**Security:** credentials live only in server-side env (`.env`). The browser bundle contains no secrets (verified: no `bolt+s://`, username, or password in client JS). API error messages are sanitised.

---

## 12. API endpoints

All routes are `force-dynamic` (no static caching of DB data).

| Method | Endpoint                              | Description                                      |
|--------|---------------------------------------|--------------------------------------------------|
| GET    | `/api/health`                         | DB connectivity check (`{status, database}`)     |
| GET    | `/api/stats`                          | Graph counts (developers, projects, skills, rels, active) |
| GET    | `/api/developers`                     | List developers (`?search=`)                     |
| GET    | `/api/developers/[id]`                | Developer detail (skills, projects, co-workers)  |
| GET    | `/api/projects`                       | List projects (`?search=&domain=`)               |
| GET    | `/api/projects/[id]`                  | Project detail (required skills, team)            |
| GET    | `/api/skills`                         | List skills (`?search=&category=`)               |
| GET    | `/api/skills/[id]`                    | Skill detail (developers, related, projects)      |
| GET    | `/api/recommend/projects?developerId=`| Projects recommended for a developer (multi-hop) |
| GET    | `/api/recommend/developers?projectId=`| Developers ranked by skill coverage for a project |
| GET    | `/api/graph/neighborhood?id=`         | 1-hop neighbourhood of any node                  |

All `id` parameters are validated as UUIDs; missing/invalid params return `400`, missing entities `404`.

---

## 13. Testing instructions

**Type-check + lint + production build**
```bash
npm run build
```

**Automatic connection + seed sanity**
```bash
npm run db:check     # verifies CognoDB reachability
npm run seed         # (re)loads demo data
```

**End-to-end browser tests (Playwright)**
These boot the dev server, drive headless Chromium against the live app, and assert the UI works (single nav, no console/network errors, real data, responsive layouts, and a security scan for leaked credentials).

```bash
npm i -D playwright
npx playwright install chromium
node scripts/e2e-runner.mjs     # starts server, runs scripts/playwright-check.mjs, kills server
```

`scripts/playwright-check.mjs` runs **55 checks** across all 7 pages, the recommendation/matching/graph/search/empty flows, mobile + desktop viewports, and a credential-leak scan. Exit code `0` = all pass.

**Screenshots for docs**
```bash
node scripts/screenshot.mjs      # writes screenshots/*.png (see §14)
```

---

## 14. Screenshots

| Page | File |
|------|------|
| Dashboard | ![Dashboard](screenshots/01-dashboard.png) |
| Developers explorer | ![Developers](screenshots/02-developers.png) |
| Projects explorer | ![Projects](screenshots/03-projects.png) |
| Skills explorer | ![Skills](screenshots/04-skills.png) |
| Developer detail | ![Developer detail](screenshots/05-developer-detail.png) |
| Project detail | ![Project detail](screenshots/06-project-detail.png) |
| Skill detail | ![Skill detail](screenshots/07-skill-detail.png) |
| Recommend projects | ![Recommend](screenshots/08-recommend.png) |
| Match developers | ![Matching](screenshots/09-matching.png) |
| Graph relationship explorer | ![Graph](screenshots/10-graph.png) |

---

## 15. Deployment instructions

Deploy to Vercel (Next.js is zero-config there). The **only** production config is three environment variables. See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for the exact steps. In short:

1. Push the repo to GitHub (`.env` is gitignored).
2. Import the repo in Vercel.
3. Set `COGNODB_URI`, `COGNODB_USERNAME`, `COGNODB_PASSWORD` as **Production** environment variables.
4. Deploy — `npm run build` runs automatically.

---

## License & notes

Built as a take-home demonstration of graph-database modelling, Cypher traversal, and a secure Next.js + CognoDB integration. No credentials are committed; seed data is synthetic.

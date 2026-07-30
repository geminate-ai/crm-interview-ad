# LankaPrint Solutions customer complaint agent

This repository is a controlled hiring exercise, not a production system. The supplied
application gives you login, customer data, a scoped CRM REST API, streaming chat,
knowledge retrieval, database seeding, and smoke tests. Your work is the agent
behaviour described in [BRIEF.md](./BRIEF.md). When you are ready to submit, follow
[CANDIDATE_SUBMISSION_GUIDE.md](./CANDIDATE_SUBMISSION_GUIDE.md).

## 1. Setup and prerequisites

- Node.js 24 or newer (`.nvmrc` pins the verified version)
- npm 10 or newer
- A model-provider key compatible with the environment variables below
- Optional for SE candidates choosing the separate-service route: Python 3.12+

From a clean checkout:

```bash
npm ci
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`. The SQLite database is created and seeded on first use.
The package lock is committed and every direct dependency is pinned.

Seeded logins:

| Customer | Email | Password |
|---|---|---|
| Nimali Perera | `nimali@example.test` | `Nimali!210` |
| Kasun Silva | `kasun@example.test` | `Kasun!420` |
| Amara Fernando | `amara@example.test` | `Amara!900` |

Seeded administrator:

| Portal | Email | Password |
|---|---|---|
| `/admin` | `admin@lankaprint.test` | `Admin!2026` |

All people, credentials, products, purchases, and complaints are fictional.

## 2. Environment variables and model-provider configuration

Copy `.env.example` to `.env` and set:

```text
OPENAI_API_KEY=
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=
```

Your implementation must use these names, must support the reviewer's replacement key,
and must not commit `.env` or a real secret.

Starter-only variables:

| Variable | Purpose |
|---|---|
| `DATABASE_PATH` | SQLite file; defaults to `./data/lankaprint.db` |
| `AGENT_DEBUG` | Optional sanitised server logging |
| `AGENT_SERVICE_URL` | Optional SE external-agent endpoint |
| `AGENT_SERVICE_SHARED_SECRET` | Optional gateway/service shared secret |

The Python service is optional and intended only for an SE candidate who documents the
decision. See `services/agent_python/README.md`. The browser always calls the supplied
TypeScript chat gateway; it never receives a CRM credential.

## 3. How to run

```bash
npm run dev
```

The first request creates and idempotently seeds the database. Reset it at any time:

```bash
npm run db:reset
```

Production check:

```bash
npm run build
npm start
```

Optional SE Python service setup:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r services/agent_python/requirements.txt
npm run dev:all
```

Set `AGENT_SERVICE_URL=http://127.0.0.1:8001/chat` first. `npm run dev:all` is
the single startup command for both processes after setup.

The customer dashboard reads CRM data through the documented REST API. The agent
implementation is in `src/agent/implementation/respond.ts`. Do not import
`src/server/db` from agent code.

The supplied `/admin` portal has a separate administrator session. Administrators can
view and create fictional customers, register purchases with an explicit
CRM-authoritative warranty status, and create complaints. It is starter infrastructure
and is outside the candidate implementation scope.

## 4. How to test

```bash
npm test
npm run typecheck
npm run build
npm run smoke
```

`npm run smoke` resets and seeds the database, boots the built app, logs in, exercises
every CRM route, sends a chat turn, checks the reply, and shuts the app down. Run it
before opening your pull request.

Public scenarios are described in `docs/PUBLIC_SCENARIOS.md`. Add your own agent tests;
reviewers also run private scenarios.

## 5. Architecture

The TanStack Start application owns login, session cookies, dashboard rendering,
streaming transport, SQLite persistence, and the CRM API. Drizzle ORM uses
`drizzle-orm/node-sqlite`; all database code is confined to `src/server/db` and the CRM
domain layer.

The chat route authenticates the browser session, generates a five-minute
customer-scoped CRM credential, and constructs the supplied CRM client. The token stays
in server-side transport code and is never a model argument. Candidate orchestration
receives a `CrmClient`, the authenticated customer identity, and the conversation turn.
Conversation messages are stored under the composite `(conversationId, customerId)`
scope, preventing a single global conversation across users.

The supplied knowledge module loads JSON, Markdown, and the frozen PDF, splits them
into passages, and ranks them with a deliberately basic BM25-style keyword score. Its
public contract is `search(query): Passage[]`.

The complaint-confirmation rule must be enforced in candidate orchestration: display a
complete draft, ask for explicit confirmation, then call `crm.createComplaint()`.
The REST API independently validates payload completeness and purchase ownership but
cannot infer conversational confirmation.

The stable `/api/agent/chat` gateway supports either the default TypeScript
implementation or an optional external service. In external mode, the customer browser
contract remains unchanged and the server relays the service's plain-text stream.

Administrator authentication uses a separate cookie and database session table.
Admin-only endpoints reject ordinary customer sessions. Admin complaint creation
derives the customer from the selected purchase on the server, and admin screens never
expose customer-scoped CRM credentials.

## 6. Known limitations and AI-assisted development disclosure

This is assessment infrastructure, not production software. It uses fictional sample
passwords, local SQLite, a compact keyword retriever, single-process session storage,
and a baseline agent reply. It has no rate limiting, key rotation service, distributed
conversation store, production observability, background jobs, or operational support
process. Human dry runs are still required to validate the advertised role time boxes.

AI coding assistants are allowed. In your pull request, disclose:

- which assistants you used;
- what you used them for;
- which parts were substantially generated;
- how you reviewed and verified the result.

Assistant use is not penalised. You must be able to explain and defend the submitted
code during the interview.

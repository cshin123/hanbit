# Hanbit (React + Spring)

A port of the Hanbit Korean-learning app (the vanilla JS version one folder up) to a **React + TypeScript**
frontend and a **Java Spring Boot** backend. Same features, same look, and the same progress format, so a
learner's existing browser progress carries over.

```
hanbit-react-spring/
├── backend/    Spring Boot 4.2 · Java 21 · JPA + H2 · Anthropic Java SDK
├── frontend/   React 18 · TypeScript · Vite 5 · react-router (hash URLs) · Vitest
└── tools/      export-content.mjs: converts ../data/*.js into backend JSON
```

## Run it

Prerequisites: JDK 21 and Node 18+. Maven isn't needed, because the `mvnw` wrapper downloads it.

**Development** (two terminals, hot reload):

```powershell
cd backend; ./mvnw spring-boot:run        # API on http://localhost:8080
cd frontend; npm install; npm run dev     # app on http://localhost:5173 (proxies /api to :8080)
```

**Single process** (what you would deploy):

```powershell
cd frontend; npm run build:backend        # builds into backend/src/main/resources/static
cd ../backend; ./mvnw spring-boot:run     # app + API on http://localhost:8080
```

**Accounts:** sign up with an email and password on first visit. Progress saved before accounts existed is
given to the first account created. Course content is public; progress and AI features need an account.

**Data:** progress is stored in `~/.hanbit/hanbit.mv.db`. Set `HANBIT_DATA_DIR` to use another folder.
The schema is managed by Flyway (`backend/src/main/resources/db/migration`).

**AI features** (optional): the server reads Anthropic credentials, and the browser never sees them.

```powershell
ant auth login        # or set ANTHROPIC_API_KEY before starting the backend
```

If your Claude Code session warns that its own `/login` is expiring, run `/login` there first. Otherwise
Claude Code may switch to this Console sign-in and bill that organisation. Without credentials, the app
runs normally and the AI features are hidden.

## Test it

```powershell
cd backend; ./mvnw test          # 36 tests: services, controllers, full-API integration
cd frontend; npm test            # 101 tests: Hangul engine, FSRS, sync, components, screens
cd frontend; npm run typecheck
```

## Content

Course content (words, Hangul, grammar, stories, dialogues) still lives in the original `../data/*.js`
files. After editing them, regenerate the backend JSON:

```powershell
node tools/export-content.mjs
```

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/content`, `/api/content/{name}` | Course content (cached 10 min) |
| GET | `/api/progress` | `{data, revision, updatedAt}`; `data` is null before the first save |
| PUT | `/api/progress` | `{data, baseRevision}` → 200 with the new revision, or **409** with `current` if stale |
| GET | `/api/ai/status` | `{enabled, model}` |
| POST | `/api/ai/chat`, `/story`, `/explain`, `/examples` | AI features (422 = declined, 503 = unavailable) |

Errors are RFC 9457 problem details (`{status, title, detail}`). `detail` is written to be shown to the learner.

See the step-by-step guide (Claude Doc) for how each part works.

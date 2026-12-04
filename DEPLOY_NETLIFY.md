# Deploying the Voice Assistant to Netlify

This project is deployed as **two parts on one Netlify site**:

| Part | Hosted on | Handles |
|---|---|---|
| React frontend (`frontend_Module_EDI_VOICE_25`) | Netlify CDN (static files) | UI, audio recording/playback |
| Express + Socket.IO backend | Netlify Server (long-lived Node process) | `/api/*`, `/socket.io/*` |
| MongoDB | MongoDB Atlas | Documents, admin content, embeddings |
| Vector search | Backend memory (cosine similarity) | No external vector database |

**You do not need to replace MongoDB or add Pinecone/Weaviate.** The code
already stores embeddings in the MongoDB `embeddings` collection and performs
cosine similarity in plain JavaScript. At startup it loads those vectors into
memory, so search is fast without a separate vector database service. A
dedicated vector database only becomes worthwhile at millions of vectors or
when many servers must share one index — neither applies here.

The only production changes are:

1. Point `MONGODB_URI` at MongoDB Atlas instead of `localhost`.
2. Set `VECTOR_STORE_SOURCE=mongodb` so vectors are loaded from MongoDB when
   the server starts.
3. Deploy with Netlify Server, which keeps the backend alive and supports
   WebSockets. This avoids serverless timeouts and the need to rewrite the app.

> **Live deployment:** <https://vit-edi-voice-assistant.netlify.app>
>
> Netlify project: `vit-edi-voice-assistant` (team `aise360`). The repository is
> linked via the Netlify API; builds are triggered with
> `netlify deploy --prod --trigger`. Automatic deploys on push require the repo
> owner to approve the Netlify GitHub App for this repository.
>
> ```bash
> npm test                       # backend smoke + speech tests
> netlify deploy --prod --trigger --message "describe the change"
> ```

---

## 1. Create a MongoDB Atlas database

1. Sign up at <https://www.mongodb.com/cloud/atlas> and create a free **M0** cluster.
2. Create a database user (Atlas → **Database Access**).
3. Allow network access (Atlas → **Network Access**):
   - For a quick start, add `0.0.0.0/0`.
   - Netlify Server egress IPs are not fixed, so an IP allowlist is not practical
     unless you route traffic through a fixed-IP proxy.
4. Copy the connection string (Atlas → **Connect** → **Drivers**). It looks like:

   ```text
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

   URL-encode special characters in the password (`@` → `%40`, `#` → `%23`,
   `:` → `%3A`, `/` → `%2F`).

Set these environment variables locally before seeding:

```env
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=edi_voice_rag
VECTOR_STORE_SOURCE=mongodb
```

---

## 2. Put data into Atlas

Choose **one** of the options below.

### Option A — fresh sample data (recommended for a demo)

The existing `data/rag.index` file references `_id` values from the old
database, so a fresh Atlas cluster must be seeded and re-embedded.

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
# Fill in MONGODB_URI, COHERE_API_KEY, GROQ_API_KEY, ELEVENLABS_API_KEY

npm run seed
```

`npm run seed` runs, in order:

1. `scripts/populateVITPuneData.js` — inserts sample departments, faculty,
   courses, hostels, notices, and FAQs.
2. `scripts/indexAdminDataToRAG.js` — generates Cohere embeddings and stores
   them in the `embeddings` collection.

At the end it prints the number of vectors in MongoDB. You can confirm in Atlas
that the `embeddings` collection is populated.

> Seeding calls the Cohere API once per item, so it can take a few minutes and
> consumes free-tier requests. Run it once per database.

To use your own content instead of the sample data, add it through the admin
panel after the first deploy, then run `node scripts/indexAdminDataToRAG.js`.

### Option B — migrate your existing MongoDB

If your local database already has the content you want, copy it to Atlas. This
preserves `_id` values, so existing vectors keep pointing at the right records.

Install the [MongoDB Database Tools](https://www.mongodb.com/docs/database-tools/)
if `mongodump`/`mongorestore` are not available, then run:

```bash
# 1. Dump the local database (use your existing database name)
mongodump --uri="mongodb://localhost:27017/YOUR_DB_NAME" --out=./mongo-dump

# 2. Restore into Atlas (same database name as MONGODB_DB_NAME)
mongorestore --uri="mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/" \
  --nsInclude="YOUR_DB_NAME.*" ./mongo-dump
```

Then set `MONGODB_DB_NAME=YOUR_DB_NAME` in `.env` and in Netlify. If the
`embeddings` collection was copied, vectors load from MongoDB on startup. If
you changed the source data, rebuild the embeddings:

```bash
node scripts/indexAdminDataToRAG.js
```

> The old README used `edi_voice_db`; the current default is `edi_voice_rag`.
> Use whichever name your existing `.env` used, and keep it consistent between
> local seeding and Netlify.

---

## 3. Deploy to Netlify

### 3.1 Push the repository

Commit the changes and push to GitHub/GitLab/Bitbucket.

> `netlify/server/index.mjs`, `netlify.toml`, and the updated backend files must
> be included in the commit.

### 3.2 Create the site

1. Netlify → **Add new site** → **Import an existing project**.
2. Select the repository.
3. Build settings are read from `netlify.toml`:
   - **Build command**: installs frontend dependencies and runs `vite build`
   - **Publish directory**: `frontend_Module_EDI_VOICE_25/dist`
   - **Node version**: `24` (Netlify Server requires Node 24+)

### 3.3 Add environment variables

Netlify → **Site configuration** → **Environment variables**. Add each key with
the **Functions** scope (the server reads them through `process.env`):

| Variable | Example | Required |
|---|---|---|
| `MONGODB_URI` | `mongodb+srv://...` | Yes |
| `MONGODB_DB_NAME` | `edi_voice_rag` | Yes |
| `VECTOR_STORE_SOURCE` | `mongodb` | Yes |
| `COHERE_API_KEY` | `...` | Yes |
| `EMBEDDING_MODEL` | `embed-english-v3.0` | Yes |
| `EMBEDDING_DIMENSION` | `1024` | Yes |
| `GROQ_API_KEY` | `...` | Yes |
| `GROQ_WHISPER_MODEL` | `whisper-large-v3` | No |
| `GROQ_LLM_MODEL` | `openai/gpt-oss-120b` | No |
| `ELEVENLABS_API_KEY` | `...` | Yes |
| `ELEVENLABS_MODEL_ID` | `eleven_turbo_v2` | No |
| `ADMIN_USERNAME` | `admin` | Yes |
| `ADMIN_PASSWORD` | a strong password | Yes |
| `ADMIN_TOKEN_SECRET` | a long random string | Yes |
| `CORS_ORIGIN` | `https://your-site.netlify.app,https://localhost,capacitor://localhost` | No |
| `NODE_ENV` | `production` | No |

Notes:

- `ADMIN_TOKEN_SECRET` must stay the same between deploys. Changing it logs out
  every admin session (tokens are stateless and HMAC-signed). Generate one with:

  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
  ```
- `CORS_ORIGIN` is not needed for same-origin web traffic. Set it when the API
  is called from another origin — in particular the Android app, whose WebView
  origin is `https://localhost`:

  ```bash
  netlify env:set CORS_ORIGIN "https://your-site.netlify.app,https://localhost,capacitor://localhost"
  ```

  If it is unset the server falls back to `*`. When it is set, every origin
  that must call the API has to appear in the list; anything else receives the
  first entry back as `Access-Control-Allow-Origin` and the browser rejects it.
- The frontend needs no environment variables; it calls the same origin. The
  Android build reads the deployed site URL from `src/config/env.js`.
- Environment values are captured at deploy time. Redeploy after changing them.

### 3.4 Netlify Server (Early Access)

The backend entry point is `netlify/server/index.mjs`. Netlify imports it once
per instance and sends `/api/*` and `/socket.io*` traffic to the exported
`http.Server` (the React build stays on the CDN).

Netlify Server is in **Early Access**. If your site does not pick it up:

- Check the deploy log for a Netlify Server/`netlify/server/index.mjs` message.
- Confirm the build uses Node 24 (`NODE_VERSION=24`).
- Check whether your team needs to enable Netlify Server Early Access.
- On Free/Personal plans a site runs **one** server instance (1 GB, shared
  vCPU). Pro/Enterprise can scale up to 3. This project sets
  `scale: { max: 1 }` in `netlify/server/index.mjs` so admin edits and the
  in-memory vector index stay consistent across requests. One instance handles
  32 concurrent requests, which is plenty for this app. Remove the cap only if
  you later move vector search to a shared store (Pinecone, Atlas Vector Search,
  etc.).

The server scales to zero when idle. On the next request, the instance starts
and loads vectors from MongoDB. The first request after idle is slower
(cold start); later requests are fast.

### Netlify limits that affect this app

- **20 seconds to send response headers.** A cold start plus a full
  speech → RAG → speech request must fit in that window. This app answers in a
  few seconds once warm; a very large vector set makes startup slower. Keep the
  dataset in the thousands of chunks, not millions.
- **30-minute request/WebSocket limit** (2 hours on Pro+). Long voice sessions
  are closed by Netlify. The frontend reconnects automatically; for very long
  sessions, start a new one after a reconnect.
- **Outbound connections close after 60 idle seconds.** The MongoDB pool is
  configured with a 30-second idle timeout, so it closes idle sockets itself
  instead of handing out a dead one.
- **Early Access requires a credit-based plan.** Free/Personal works but runs a
  single instance.

---

## 4. Verify the deployment

Replace `SITE` with your Netlify domain.

### Health check

```bash
curl https://SITE.netlify.app/api/voice/health
```

Expected (values vary):

```json
{
  "success": true,
  "status": "healthy",
  "services": {
    "whisper": "groq-configured",
    "llm": "groq-configured",
    "elevenlabs": "configured",
    "mongodb": "connected",
    "vectorStore": "ready (123 vectors, mongodb)"
  }
}
```

If `mongodb` is `disconnected` or `vectorStore` says `not initialized`, the
instance could not reach Atlas or the database has no embeddings. Check the
function/server logs and the Atlas network allowlist.

### Text pipeline (no microphone needed)

```bash
curl -X POST https://SITE.netlify.app/api/voice/text \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"Tell me about the Computer Engineering department\"}"
```

A successful response contains `data.response` and base64 `data.audio`.

### Voice pipeline

Open the site, allow microphone access, and ask a question. The browser posts
audio to `/api/voice/process`.

### Admin panel

Use the **Admin** entry in the app, then log in with `ADMIN_USERNAME` and
`ADMIN_PASSWORD`. Admin login returns a signed token stored in `localStorage`.

### Socket.IO

The UI uses HTTP endpoints, but Socket.IO is available at the same origin:

```js
import { io } from 'socket.io-client';

const socket = io('https://SITE.netlify.app');
socket.on('connect', () => console.log('connected', socket.id));
```

---

## 5. How data stays in sync

- Admin creates/updates go to MongoDB and update the in-memory vector store.
- When the instance restarts or scales to zero and back, vectors are reloaded
  from MongoDB (`VECTOR_STORE_SOURCE=mongodb`).
- The vector index file is **not** written in production. Netlify's filesystem
  is read-only except `/tmp`, and MongoDB is the source of truth.
- `data/rag.index` is bundled only as a fallback for `VECTOR_STORE_SOURCE=file`.
- Netlify Server externalizes npm packages, so `netlify.toml` includes
  `node_modules/**` in the server bundle. Without it the instance starts and
  then fails with `Cannot find module 'express'`.

---

## 6. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Deploy fails: Node version | Set `NODE_VERSION=24` (already in `netlify.toml`). Netlify Server needs Node 24+. |
| `MongoServerError: bad auth` | Wrong Atlas user/password, or the password is not URL-encoded in `MONGODB_URI`. |
| `Could not connect to any servers` / timeout | Atlas Network Access does not allow the connection. Add `0.0.0.0/0` temporarily. |
| Health shows `vectorStore: ready (0 vectors, mongodb)` | The `embeddings` collection is empty. Run `npm run seed` against the same `MONGODB_URI`. |
| Answers have no college context | Embeddings or documents are missing, or `EMBEDDING_MODEL` / `EMBEDDING_DIMENSION` changed after indexing. Re-run `node scripts/indexAdminDataToRAG.js`. |
| Admin login works but expires immediately after redeploy | `ADMIN_TOKEN_SECRET` changed or is not set. Set one stable value in Netlify. |
| `/api/*` returns 404 | Netlify Server did not start. Check the deploy log for the entry file, Node version, and top-level initialization errors. |
| `Cannot find module 'express'` | The server bundle has no `node_modules`. Keep `includedFiles = ["data/rag.index", "node_modules/**"]` in `[server]`. |
| Atlas `SSL alert number 80` / TLS internal error | Netlify's IP is not allowlisted in Atlas. Add `0.0.0.0/0` under Network Access. |
| WebSocket fails, HTTP works | Confirm `/socket.io*` is routed to the server and the client connects to the site origin. On Free/Personal plans only one server instance runs, so no sticky-session issue. |
| First request after idle is slow | Expected scale-to-zero cold start; vectors reload from MongoDB. |
| Admin edits disappear after idle | Check `VECTOR_STORE_SOURCE=mongodb`; with `file`, edits only live in memory / the read-only bundle. |
| `pdf-parse`/`tiktoken` errors | Both are loaded lazily with fallbacks and are only needed for document upload or token counting. |
| 500 from chat: `model_not_found` / 404 | Groq retired `GROQ_LLM_MODEL`. List available models with `curl https://api.groq.com/openai/v1/models -H "Authorization: Bearer $GROQ_API_KEY"` and set a current one (`openai/gpt-oss-120b` by default). |
| `502 Bad Gateway` on the first request | Cold start took longer than the 20-second header timeout. Retry once; if it persists, reduce startup work or vector count. |
| ElevenLabs `paid_plan_required` / 402 | The account is on the free tier and that voice is a library voice. The app's default voice (`EXAVITQu4vr4xnSDxMaL`, "Sarah") is a premade voice and works on free tier. |
| WebSocket disconnects after ~30 minutes | Netlify closes long-lived connections at the request-duration limit. The client reconnects; this is expected. |

---

## 7. If Netlify Server Early Access is unavailable

Netlify Server is the only Netlify feature that can run this backend as-is,
because the app needs long-lived HTTP requests and WebSockets. If Early Access
is not enabled on your account, you do not need to change the database or the
code; host the **backend** on a Node host (Render, Railway, Fly.io) and keep
the **frontend** on Netlify:

1. Deploy the repo root to the Node host with the same environment variables.
   Start command: `npm start`.
2. Set `VITE_API_BASE_URL=https://your-backend.example.com` in the Netlify
   environment and redeploy the frontend.
3. Add the Netlify site origin to `CORS_ORIGIN` on the backend.

This is a hosting-only fallback: MongoDB, embeddings, admin data, and the API
stay exactly the same.

## 8. Local production test (optional)

To run the exact Netlify entry point locally, install the Netlify CLI and run:

```bash
npm install -g netlify-cli
netlify dev
```

Make sure `.env` contains the Atlas URI and API keys, and
`VECTOR_STORE_SOURCE=mongodb`.

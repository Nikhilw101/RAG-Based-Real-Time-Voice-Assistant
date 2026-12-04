# EDI Voice Model Backend

Real-time voice assistant backend with complete pipeline: **Groq Whisper API (Speech-to-Text) → Groq LLM + Vector RAG (Text Processing) → ElevenLabs (Text-to-Speech)**

> **Deploying to Netlify?** See [DEPLOY_NETLIFY.md](./DEPLOY_NETLIFY.md). The app runs on Netlify's long-lived Node server with MongoDB Atlas; no external vector database is required.

## 🚀 Features

- **Real-time Voice Processing**: WebSocket support for low-latency streaming
- **Speech-to-Text**: Groq Whisper API (whisper-large-v3, 2-5s response time, 99+ languages)
- **Vector RAG**: Cohere embeddings + in-process cosine-similarity search + MongoDB + Groq LLM for contextual responses
- **Multilingual Support**: Auto-detects and responds in Marathi, Hindi, and English
- **Text-to-Speech**: ElevenLabs API (Free Tier) for natural, emotional voice output
- **Optimized Pipeline**: Fast, efficient processing with proper error handling

## 📋 Flow

```
User Voice Input 
    ↓
Groq Whisper API (Speech-to-Text + Language Detection)
    ↓
Vector RAG (Cohere Embeddings → Vector Search → MongoDB → Groq LLM)
    ↓
ElevenLabs (Text-to-Speech)
    ↓
Audio Response
```

## 🛠️ Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in the API keys:

```bash
cp .env.example .env
```

Key settings:

```env
# Server Configuration
PORT=3000
NODE_ENV=development
CORS_ORIGIN=*

# Groq API (Whisper + LLM)
GROQ_API_KEY=your_groq_api_key
GROQ_WHISPER_MODEL=whisper-large-v3
GROQ_LLM_MODEL=openai/gpt-oss-120b
GROQ_TEMPERATURE=0.3
GROQ_MAX_TOKENS=1500

# Cohere API (Embeddings)
COHERE_API_KEY=your_cohere_api_key
EMBEDDING_MODEL=embed-english-v3.0
EMBEDDING_DIMENSION=1024

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/
MONGODB_DB_NAME=edi_voice_rag

# ElevenLabs API (Text-to-Speech)
ELEVENLABS_API_KEY=your_elevenlabs_api_key
ELEVENLABS_MODEL_ID=eleven_turbo_v2

# Vector store: mongodb (recommended) or file
VECTOR_STORE_SOURCE=mongodb
FAISS_INDEX_PATH=./data/rag.index

# Admin panel (change these before deploying)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change-me-before-deploying
ADMIN_TOKEN_SECRET=generate-a-long-random-string
```

> `EMBEDDING_MODEL` and `EMBEDDING_DIMENSION` must match each other. The default
> `embed-english-v3.0` produces 1024-dimensional vectors.

### 2b. Frontend (Optional)

```bash
cd frontend_Module_EDI_VOICE_25
npm install
npm run dev
```

The Vite dev server proxies `/api` and `/socket.io` to `http://localhost:3000`,
so no API URL needs to be configured. See `frontend_Module_EDI_VOICE_25/.env.example`.

The production site runs at
<https://vit-edi-voice-assistant.netlify.app>. The Android app (Capacitor
wrapper, calls the deployed API) is documented in [`ANDROID_APK.md`](ANDROID_APK.md).

### 3. Prepare Dataset & Database

1. **MongoDB**: Ensure MongoDB is running locally (or use a MongoDB Atlas URI) and update `MONGODB_URI` in `.env`.

2. **Curated VIT Pune knowledge (recommended)**: `data/vitPuneKnowledge.json`
   holds the source-backed facts the assistant answers from — about, history,
   admissions, intake, fees, placements, hostels, library, canteen, rankings,
   accreditations, research, student life, alumni and contacts, each with a
   `source` URL from <https://www.vit.edu>. Embed and index it with:
   ```bash
   npm run index:vit
   ```

3. **Remove legacy sample vectors** (once, for databases seeded before the
   curated knowledge base). The original demo seed used placeholder faculty,
   hostel and fee data that contradicted the official figures:
   ```bash
   node scripts/purgeStaleRAGData.js
   ```

4. **Admin data** (optional): if you maintain departments, faculty, courses,
   hostels, notices or FAQs in the admin panel, index them with:
   ```bash
   node scripts/indexAdminDataToRAG.js
   ```

5. **Verify**: The indexing scripts print the number of vectors stored in MongoDB. The running server loads them from MongoDB on startup.

### 4. Start Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

## 📡 API Endpoints

### POST `/api/voice/process`
Process audio through complete pipeline (Voice → Text → RAG → Voice)

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body: `audio` (file) - Audio file (wav, mp3, webm, ogg, m4a)

**Response:**
```json
{
  "success": true,
  "data": {
    "transcribedText": "User's spoken text",
    "response": "AI generated response",
    "audio": "base64_encoded_audio",
    "audioFormat": "audio/mpeg"
  }
}
```

### POST `/api/voice/text`
Process text through pipeline (Text → RAG → Voice) - skips Whisper

**Request:**
- Method: `POST`
- Content-Type: `application/json`
- Body:
```json
{
  "text": "User's text input"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "response": "AI generated response",
    "audio": "base64_encoded_audio",
    "audioFormat": "audio/mpeg"
  }
}
```

### GET `/api/voice/health`
Health check endpoint

**Response:**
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
  },
  "timestamp": "2025-01-XX..."
}
```

## 🔌 WebSocket Events

### Client → Server

#### `voice:audio`
Send audio data for processing
```javascript
socket.emit('voice:audio', {
  audio: 'base64_encoded_audio' // or buffer
});
```

#### `voice:text`
Send text for processing (skips Whisper)
```javascript
socket.emit('voice:text', {
  text: 'User input text'
});
```

#### `voice:stream:start`
Start streaming session
```javascript
socket.emit('voice:stream:start');
```

#### `voice:stream:chunk`
Send audio chunk
```javascript
socket.emit('voice:stream:chunk', 'base64_encoded_chunk');
```

#### `voice:stream:end`
End streaming session
```javascript
socket.emit('voice:stream:end');
```

### Server → Client

#### `voice:response`
Complete response from pipeline
```javascript
socket.on('voice:response', (data) => {
  // data.transcribedText (if voice input)
  // data.response (AI response)
  // data.audio (base64 encoded audio)
  // data.audioFormat
});
```

#### `voice:error`
Error occurred during processing
```javascript
socket.on('voice:error', (error) => {
  // error.message
});
```

#### `voice:stream:transcript`
Real-time transcript (during streaming)
```javascript
socket.on('voice:stream:transcript', (data) => {
  // data.text
});
```

#### `voice:stream:complete`
Stream processing complete
```javascript
socket.on('voice:stream:complete', (data) => {
  // Complete response data
});
```

## 📁 Project Structure

```
.
├── server.js                    # Main server entry point
├── routes/
│   └── voiceRoutes.js          # API route definitions
├── controllers/
│   ├── voiceController.js      # Request handlers
│   └── admin/                  # Admin controllers
├── services/
│   ├── groqWhisperService.js   # Groq Whisper STT service
│   ├── groqLLMService.js       # Groq LLM service
│   ├── ragService.js           # Vector RAG orchestrator
│   ├── faissService.js         # In-memory vector search
│   ├── embeddingService.js     # Cohere embeddings
│   ├── mongodbService.js       # MongoDB operations
│   ├── elevenlabsService.js    # ElevenLabs TTS service
│   └── voicePipelineService.js # Pipeline orchestrator
├── sockets/
│   └── voiceSocket.js          # WebSocket handlers
├── middleware/
│   └── adminAuth.js            # Stateless HMAC admin auth
├── utils/
│   ├── logger.js               # Logging utility
│   └── errorHandler.js         # Error handling
├── scripts/
│   ├── populateVITPuneData.js  # Seed sample college data
│   └── indexAdminDataToRAG.js  # Build embeddings
├── netlify/
│   └── server/index.mjs        # Netlify Server entry point
├── netlify.toml                # Netlify build + server config
└── data/
    └── rag.index               # Optional file-backed vector index
```

## 🔧 Services

### Groq Whisper Service
- **Model**: `whisper-large-v3` (API-based, fast and accurate)
- **Speed**: 2-5 seconds (vs 30+ seconds for local models)
- **Languages**: 99+ languages with auto-detection
- **Features**: Multilingual support (Marathi, Hindi, English), robust language detection

### Vector RAG Service
- **Embeddings**: Cohere `embed-english-v3.0` by default (1024 dimensions); set
  `EMBEDDING_MODEL=embed-multilingual-v3.0` for multilingual embeddings
- **Vector Search**: In-process cosine similarity over `Float32Array` vectors
  (pure JavaScript, no native FAISS binary)
- **Vector Source**: `VECTOR_STORE_SOURCE=mongodb` loads vectors from the
  `embeddings` collection at startup; `file` loads `data/rag.index`
- **Database**: MongoDB for structured data storage
- **LLM**: Groq `openai/gpt-oss-120b` for response generation
- **Functionality**:
  - Converts queries to embeddings
  - Searches the in-memory vector index for relevant context
  - Retrieves full documents from MongoDB
  - Generates contextual responses using Groq LLM
  - Supports multilingual queries and responses

### ElevenLabs Service
- **Model**: `eleven_turbo_v2` (optimized for speed; multilingual model is used
  automatically for Hindi and Marathi)
- **Features**: Emotional, natural voice output with multilingual support
- **Voice Settings**: Configurable stability, similarity boost, style

## 🚨 Error Handling

All endpoints return consistent error format:
```json
{
  "success": false,
  "error": "Error message"
}
```

## 📝 Notes

- **Free Tier APIs**: Groq (Whisper + LLM), Cohere (Embeddings), ElevenLabs (TTS)
- Audio files limited to **10MB** per request
- Vector search is pure JavaScript, so no native FAISS build step is required
- MongoDB stores documents, embeddings, and admin content
- Supports **Marathi, Hindi, and English** with auto-detection
- Requires **Node.js 20+** locally; Netlify Server requires **Node.js 24+**

## 🔐 Security

- API keys stored in `.env` (never commit to git)
- CORS configurable via environment variables
- Rate limiting to prevent abuse
- Input validation on all endpoints

## 📄 License

ISC

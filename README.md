# EDI Voice Model Backend

Real-time voice assistant backend with complete pipeline: **Groq Whisper API (Speech-to-Text) → Groq LLM + Vector RAG (Text Processing) → ElevenLabs (Text-to-Speech)**

## 🚀 Features

- **Real-time Voice Processing**: WebSocket support for low-latency streaming
- **Speech-to-Text**: Groq Whisper API (whisper-large-v3, 2-5s response time, 99+ languages)
- **Vector RAG**: Cohere embeddings + FAISS vector search + MongoDB + Groq LLM for contextual responses
- **Multilingual Support**: Auto-detects and responds in Marathi, Hindi, and English
- **Text-to-Speech**: ElevenLabs API (Free Tier) for natural, emotional voice output
- **Optimized Pipeline**: Fast, efficient processing with proper error handling

## 📋 Flow

```
User Voice Input 
    ↓
Groq Whisper API (Speech-to-Text + Language Detection)
    ↓
Vector RAG (Cohere Embeddings → FAISS Search → MongoDB → Groq LLM)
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

Create a `.env` file in the root directory:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN=*

# Groq API (Free Tier - Whisper + LLM)
GROQ_API_KEY=your_groq_api_key
GROQ_WHISPER_MODEL=whisper-large-v3
GROQ_LLM_MODEL=llama-3.3-70b-versatile
GROQ_TEMPERATURE=0.7
GROQ_MAX_TOKENS=1000

# Cohere API (Free Tier - Embeddings)
COHERE_API_KEY=your_cohere_api_key
COHERE_MODEL=embed-multilingual-v3.0

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/edi_voice_db
MONGODB_DB_NAME=edi_voice_db

# ElevenLabs API (Free Tier - Text-to-Speech)
ELEVENLABS_API_KEY=your_elevenlabs_api_key
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
ELEVENLABS_MODEL_ID=eleven_turbo_v2_5

# FAISS Configuration
FAISS_INDEX_PATH=./data/faiss_index
VECTOR_DIMENSION=1024

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=20

# Logging
LOG_LEVEL=info
```

### 3. Prepare Dataset & Database

1. **MongoDB**: Ensure MongoDB is running locally or update `MONGODB_URI` in `.env`
2. **Index Data**: Run the indexing script to populate MongoDB and create FAISS vector index:
   ```bash
   node scripts/indexAdminDataToRAG.js
   ```
3. **Verify**: Check that data is indexed in MongoDB and FAISS index is created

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
    "groqWhisper": "configured",
    "groqLLM": "configured",
    "cohere": "configured",
    "mongodb": "connected",
    "faiss": "loaded",
    "elevenlabs": "configured"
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
│   ├── faissService.js         # FAISS vector search
│   ├── embeddingService.js     # Cohere embeddings
│   ├── mongodbService.js       # MongoDB operations
│   ├── elevenlabsService.js    # ElevenLabs TTS service
│   └── voicePipelineService.js # Pipeline orchestrator
├── sockets/
│   └── voiceSocket.js          # WebSocket handlers
├── middleware/
│   └── rateLimiter.js          # Rate limiting
├── utils/
│   ├── logger.js               # Logging utility
│   └── errorHandler.js         # Error handling
├── scripts/
│   └── indexAdminDataToRAG.js  # Data indexing script
└── data/
    └── faiss_index/            # FAISS vector index
```

## 🔧 Services

### Groq Whisper Service
- **Model**: `whisper-large-v3` (API-based, fast and accurate)
- **Speed**: 2-5 seconds (vs 30+ seconds for local models)
- **Languages**: 99+ languages with auto-detection
- **Features**: Multilingual support (Marathi, Hindi, English), robust language detection

### Vector RAG Service
- **Embeddings**: Cohere `embed-multilingual-v3.0` (1024 dimensions)
- **Vector Search**: FAISS for fast similarity search
- **Database**: MongoDB for structured data storage
- **LLM**: Groq `llama-3.3-70b-versatile` for response generation
- **Functionality**: 
  - Converts queries to embeddings
  - Searches FAISS index for relevant context
  - Retrieves full documents from MongoDB
  - Generates contextual responses using Groq LLM
  - Supports multilingual queries and responses

### ElevenLabs Service
- **Model**: `eleven_turbo_v2_5` (optimized for speed)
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
- Rate limiting: **20 requests per minute** (configurable)
- Vector search powered by FAISS for fast similarity matching
- MongoDB stores indexed documents for retrieval
- Supports **Marathi, Hindi, and English** with auto-detection

## 🔐 Security

- API keys stored in `.env` (never commit to git)
- CORS configurable via environment variables
- Rate limiting to prevent abuse
- Input validation on all endpoints

## 📄 License

ISC

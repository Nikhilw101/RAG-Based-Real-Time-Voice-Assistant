# Project Architecture and Flow Documentation

## 1. File-by-File Summary

### Backend (Root & Core)
- **server.js**: Main entry point, initializes Express app, connects to DB, sets up middleware and routes.
- **package.json**: Manages project dependencies and scripts.
- **.env**: Stores environment variables (API keys, DB URIs).

### Backend - Services (`/services`)
- **geminiRagService.js**: Core RAG engine using Gemini Flash/Pro; handles retrieval, caching, and multilingual response generation.
- **faissService.js**: Manages FAISS vector store for semantic search; handles adding/searching vectors and saving/loading index.
- **embeddingService.js**: Generates text embeddings using Cohere API (`embed-english-v3.0`) for vector search.
- **mongodbService.js**: Handles MongoDB operations for structured data (CRUD for departments, faculty, etc.).
- **whisperService.js**: Handles speech-to-text conversion using OpenAI Whisper (or Groq/Deepgram alternatives).
- **voicePipelineService.js**: Orchestrates the voice processing pipeline (Audio -> Text -> RAG -> Audio).
- **elevenlabsService.js**: Handles text-to-speech generation using ElevenLabs API.
- **groqLLMService.js**: Alternative LLM service using Groq for ultra-fast inference.
- **groqWhisperService.js**: Alternative speech-to-text using Groq's Whisper implementation.
- **documentExtractionService.js**: Extracts text content from uploaded documents (PDFs, etc.).
- **webSearchService.js**: Performs web searches for real-time information (fallback or enhancement).
- **hotReloadService.js**: Manages hot reloading of server components during development.
- **simpleRAGService.js**: A lighter version of the RAG service for basic testing or fallback.

### Backend - Controllers (`/controllers`)
- **admin/courseController.js**: Manages course-related API endpoints (add, update, delete courses).
- **admin/departmentController.js**: Manages department data endpoints.
- **admin/facultyController.js**: Manages faculty profile endpoints.
- **admin/hostelController.js**: Manages hostel information endpoints.
- **admin/noticeController.js**: Manages notices and announcements.
- **admin/documentController.js**: Handles document uploads and processing for the knowledge base.
- **voiceController.js**: Handles voice interaction endpoints (upload audio, get response).

### Backend - Routes (`/routes`)
- **admin/index.js**: Aggregates all admin-related routes.
- **admin/voiceRoutes.js**: Defines routes for voice interaction features.

### Backend - Middleware (`/middleware`)
- **adminAuth.js**: Authenticates admin users (protects admin routes).
- **rateLimiter.js**: Limits API request rates to prevent abuse.

### Backend - Utils (`/utils`)
- **logger.js**: Centralized logging utility for debugging and monitoring.
- **mongodbConnection.js**: Manages connection to MongoDB database.
- **chunkingUtility.js**: Splits large texts into smaller chunks for embedding and indexing.
- **errorHandler.js**: Centralized error handling middleware.

### Backend - Scripts (`/scripts`)
- **populateRealVITPuneData.js**: Scrapes/Loads real VIT Pune data into MongoDB.
- **indexAdminDataToRAG.js**: Syncs data from MongoDB to the FAISS vector index.
- **migrateData.js**: Helper script to migrate data between schemas or databases.
- **comprehensiveSystemTest.js**: Runs full system tests to verify all components.
- **comprehensiveRagTest.js**: Specifically tests the RAG pipeline accuracy.
- **checkDatabase.js**: Utility to verify database connectivity and content.
- **getVoices.js**: Fetches available voices from TTS provider.

### Frontend (`/src`)
- **App.jsx**: Main React component, sets up routing and global context.
- **main.jsx**: Entry point, mounts the React app to the DOM.
- **index.css**: Global styles and Tailwind imports.

### Frontend - Pages (`/src/pages`)
- **LandingPage.jsx**: The main user interface with the 3D avatar and voice interaction.
- **ConversationPage.jsx**: Handles the active voice conversation UI.
- **HistoryPage.jsx**: Displays past conversation history.

### Frontend - Components (`/src/components`)
- **ChatBubble.jsx**: Renders individual chat messages (user/AI).
- **MicButton.jsx**: Interactive microphone button with animation states.
- **VoiceVisualizer.jsx**: Visualizes audio input/output waves.
- **Header.jsx**: Navigation header component.
- **SettingsDrawer.jsx**: UI for adjusting settings (voice, speed, etc.).

### Frontend - Context (`/src/context`)
- **AudioContext.jsx**: Manages audio state (recording, playing, permissions).
- **ConversationContext.jsx**: Manages conversation state (messages, history).

### Frontend - Admin (`/src/admin`)
- **AdminRouter.jsx**: Handles routing within the admin panel.
- **pages/Dashboard.jsx**: Main admin dashboard overview.
- **pages/Login.jsx**: Admin login page.
- **pages/DepartmentManager.jsx**: UI for managing departments.
- **pages/FacultyManager.jsx**: UI for managing faculty.
- **pages/CourseManager.jsx**: UI for managing courses.
- **pages/HostelManager.jsx**: UI for managing hostels.
- **pages/NoticeManager.jsx**: UI for managing notices.
- **pages/DocumentManager.jsx**: UI for uploading and indexing documents.
- **pages/FAQManager.jsx**: UI for managing FAQs.

---

## 2. System Architecture & Flow

### User Flow (The "Voice" Experience)
1.  **Input**: User clicks the Mic button on the frontend (`LandingPage`/`MicButton`).
2.  **Capture**: `AudioContext` captures the microphone stream.
3.  **Transmission**: Audio blob is sent to the backend `/api/voice/process` endpoint via `voiceController`.
4.  **Transcription (STT)**: `whisperService` converts audio to text.
5.  **Processing (The "Brain")**:
    *   The text query is passed to `geminiRagService`.
    *   **Retrieval**: The service searches for relevant info using `faissService` (vector search) and keyword matching.
    *   **Generation**: Retrieved context + User Query are sent to Gemini LLM to generate a natural, friendly response in the correct language.
6.  **Synthesis (TTS)**: The text response is sent to `elevenlabsService` to generate speech audio.
7.  **Output**: Audio and text are sent back to the frontend.
8.  **Playback**: Frontend plays the audio and displays the text in a chat bubble.

### Admin Flow (The "Knowledge" Management)
1.  **Login**: Admin logs in via `Login.jsx` (authenticated by `adminAuth`).
2.  **Data Entry**: Admin adds/edits data (e.g., new faculty, notice) via the Dashboard pages.
3.  **Storage**: Data is stored in **MongoDB** via `mongodbService`.
4.  **Indexing**: When data is saved or explicitly synced:
    *   Text content is generated from the structured data.
    *   `embeddingService` creates vectors for this text using Cohere.
    *   `faissService` adds these vectors to the index.
5.  **Result**: The new data becomes immediately available for the User Voice Flow.

---

## 3. Data Flow & Storage

### MongoDB (Structured Data)
*   **Role**: Primary source of truth. Stores structured, editable data.
*   **Collections**: `departments`, `faculties`, `courses`, `hostels`, `notices`, `documents`.
*   **Usage**: Admin panel reads/writes directly here.

### FAISS (Vector Data)
*   **Role**: Semantic search engine. Stores "embeddings" (mathematical representations of text).
*   **Storage**: Saved as a binary index file (`rag.index`) and a metadata map (`rag-metadata.json`).
*   **Usage**: `geminiRagService` queries this to find "conceptually similar" information, even if keywords don't match exactly (e.g., "Where can I sleep?" matches "Hostel facilities").

### Cohere (The "Translator" to Math)
*   **Role**: Converts text into vectors.
*   **Model**: `embed-english-v3.0`.
*   **Process**: Text -> Cohere API -> Vector (Array of 1024 numbers).

---

## 4. Technology Deep Dive

### What is Cohere?
Cohere is an AI platform used here specifically for **Embeddings**. It takes a sentence like "Computer Science Department" and turns it into a list of numbers (a vector) that represents its *meaning*. This allows the system to understand that "CS Dept" and "Computer Engineering" are related.

### What is FAISS?
**Facebook AI Similarity Search (FAISS)** is a library for efficient similarity search of dense vectors.
*   **In this project**: It acts as a specialized database that can answer the question: "Which stored vector is closest to the user's query vector?"
*   **Why?**: It's incredibly fast (O(1) or O(log n)) compared to scanning the whole database.

### What is RAG (Retrieval-Augmented Generation)?
RAG is the technique that makes the AI "smart" about VIT Pune without retraining it.
1.  **Retrieval**: When a user asks a question, we first *retrieve* relevant facts from our FAISS/MongoDB knowledge base.
2.  **Augmentation**: We take those facts and paste them into the prompt sent to Gemini.
    *   *Prompt*: "You are a helpful assistant. Here is some info: [Retrieved Facts]. Answer the user's question: [User Query]."
3.  **Generation**: Gemini generates the final answer based on the facts we gave it.

### Project Novelty
1.  **Hybrid Search**: Combines **Keyword Search** (for exact matches like "CSE") with **Vector Search** (for concepts) for maximum accuracy.
2.  **Multilingual RAG**: The system enforces language consistency. If you ask in Marathi, it retrieves English data but answers in Marathi.
3.  **Real-time Voice Pipeline**: Seamlessly stitches STT (Whisper), LLM (Gemini), and TTS (ElevenLabs) for a conversational experience.
4.  **Dynamic Knowledge Base**: Unlike static chatbots, this one learns instantly when the Admin updates the MongoDB panel.

---

## 5. Real-World Example Walkthrough

**Scenario**: A student asks about the hostel fees in Hindi.

**1. User Input (Voice)**
*   **User says**: "Hostel ki fees kitni hai?" (How much are the hostel fees?)
*   **Audio**: Captured by microphone.

**2. Speech-to-Text (qrok)**
*   **Input**: Audio file.
*   **Process**:  AI analyzes the audio waves.
*   **Output Text**: "Hostel ki fees kitni hai?"

**3. Vector Embedding (Cohere)**
*   **Input**: "Hostel ki fees kitni hai?"
*   **Process**: Cohere converts this Hindi/Hinglish sentence into a mathematical vector (e.g., `[0.12, -0.45, 0.88, ...]`).
*   **Note**: Even though the query is in Hindi, the vector represents the *concept* of "Hostel Fees".

**4. Retrieval (FAISS)**
*   **Process**: FAISS searches the vector database for vectors close to `[0.12, -0.45, 0.88, ...]`.
*   **Match Found**: It finds a document stored in English:
    > *Document ID 101*: "The annual fee for the Boys Hostel is ₹1,10,000 and for the Girls Hostel is ₹1,15,000."
*   **Why?**: Because the *concept* of "Hostel Fees" (English) and "Hostel ki fees" (Hindi) are mathematically similar in the vector space.

**5. Augmentation (RAG)**
*   **System constructs a prompt for Gemini**:
    ```text
    System: You are a helpful assistant.
    Context: "The annual fee for the Boys Hostel is ₹1,10,000 and for the Girls Hostel is ₹1,15,000."
    User Question: "Hostel ki fees kitni hai?"
    Instruction: Answer in Hindi/Hinglish as the user asked.
    ```

**6. Generation (Gemini)**
*   **Input**: The prompt above.
*   **Process**: Gemini understands the English context but follows the instruction to answer in Hindi.
*   **Output Text**: "Boys Hostel ki fees ₹1,10,000 hai aur Girls Hostel ki fees ₹1,15,000 hai."

**7. Text-to-Speech (ElevenLabs)**
*   **Input**: "Boys Hostel ki fees ₹1,10,000 hai aur Girls Hostel ki fees ₹1,15,000 hai."
*   **Process**: ElevenLabs generates a natural-sounding voice audio file.

**8. Final Output**
*   **User Hears**: The Hindi answer spoken out loud.
*   **User Sees**: The text displayed in the chat bubble.

---

## 6. Admin Panel Deep Dive

### How the Admin Panel Works

The admin panel is the **control center** for managing all the knowledge that the AI assistant can access. It provides a web-based interface for administrators to add, edit, and delete structured data without touching code.

#### Admin Panel Architecture

**Frontend Components** (`/src/admin/pages/`)
*   **Dashboard.jsx**: Overview of system statistics (total departments, faculty, documents, etc.)
*   **DepartmentManager.jsx**: CRUD interface for departments
*   **FacultyManager.jsx**: CRUD interface for faculty members
*   **CourseManager.jsx**: CRUD interface for courses
*   **HostelManager.jsx**: CRUD interface for hostel information
*   **NoticeManager.jsx**: CRUD interface for notices and announcements
*   **DocumentManager.jsx**: File upload interface for PDFs and Word documents
*   **FAQManager.jsx**: CRUD interface for frequently asked questions

**Backend Controllers** (`/controllers/admin/`)
*   Each controller handles HTTP requests (GET, POST, PUT, DELETE) for its respective data type
*   Controllers use `mongodbService` to interact with the database
*   Example: `facultyController.js` handles `/api/admin/faculty` endpoints

**Data Flow in Admin Panel**:
1.  **User Action**: Admin fills out a form (e.g., "Add New Faculty")
2.  **Frontend Validation**: React validates the input fields
3.  **API Request**: Frontend sends POST request to `/api/admin/faculty`
4.  **Backend Processing**: `facultyController` receives the request
5.  **Database Storage**: Controller calls `mongodbService.createFaculty(data)`
6.  **MongoDB Write**: Data is stored in the `faculty` collection
7.  **Response**: Success message sent back to frontend
8.  **UI Update**: Frontend refreshes the faculty list

---

## 7. The Reindexing Process

### Why Reindexing is Needed

When you add data through the admin panel (e.g., a new department), it gets stored in **MongoDB**. However, the RAG system searches using **FAISS**, which is a separate vector database. To make the new data searchable, we need to:

1.  Convert the text data into **embeddings** (vectors)
2.  Add those embeddings to the **FAISS index**

This process is called **reindexing**.

### Two Types of Reindexing

#### 1. **Automatic Reindexing** (For Uploaded Documents)

When you upload a PDF or Word document through the **DocumentManager**, reindexing happens **automatically** in real-time:

**Step-by-Step Process**:

1.  **Upload**: Admin selects a file in `DocumentManager.jsx`
2.  **File Transfer**: File is sent to `/api/admin/documents/upload` via `multer` middleware
3.  **Text Extraction** (`documentExtractionService.js`):
    *   **PDF**: Uses `pdf-parse` library to extract text from all pages
    *   **Word**: Uses `mammoth` library to extract text from .docx/.doc files
    *   **Output**: Raw text string (e.g., "VIT Pune was established in 1983...")
4.  **Chunking** (`documentExtractionService.js`):
    *   Text is split into smaller chunks (default: 500 characters with 50 character overlap)
    *   **Why overlap?** To preserve context across chunk boundaries
    *   **Example**: 
        *   Chunk 1: "VIT Pune offers undergraduate programs in Computer Science..."
        *   Chunk 2: "...Computer Science, Mechanical Engineering, and Electronics..."
5.  **Embedding Generation** (`embeddingService.js`):
    *   Each chunk is sent to **Cohere API** (`embed-english-v3.0` model)
    *   Cohere returns a 1024-dimensional vector for each chunk
    *   **Example**: `[0.234, -0.567, 0.891, ..., 0.123]` (1024 numbers)
6.  **MongoDB Storage**:
    *   **Documents Collection**: Stores file metadata (filename, size, upload date)
    *   **Embeddings Collection**: Stores each chunk with its vector:
        ```json
        {
          "doc_id": "507f1f77bcf86cd799439011",
          "chunk_index": 0,
          "chunk": "VIT Pune offers undergraduate programs...",
          "embedding": [0.234, -0.567, ...],
          "category": "uploaded_document",
          "title": "VIT_Brochure.pdf",
          "lang": "en"
        }
        ```
7.  **FAISS Indexing** (`faissService.js`):
    *   Vectors are added to the in-memory FAISS index
    *   FAISS creates a mathematical structure for fast similarity search
    *   Index is saved to disk (`./data/rag.index`)
8.  **Immediate Availability**: The document is now searchable via voice queries!

**Technologies Used**:
*   **multer**: Handles multipart/form-data file uploads (max 50MB)
*   **pdf-parse**: Extracts text from PDF files
*   **mammoth**: Extracts text from Word documents (.doc, .docx)
*   **Cohere API**: Generates embeddings from text
*   **FAISS**: Stores and searches vectors efficiently

#### 2. **Manual Reindexing** (For Admin Panel Data)

When you add structured data (departments, faculty, courses, etc.), you need to run a **script** to index it:

**Method 1: Using the Script** (`/scripts/indexAdminDataToRAG.js`)

```bash
node scripts/indexAdminDataToRAG.js
```

**What This Script Does**:

1.  **Connects to MongoDB**: Retrieves all data from collections
2.  **Clears Old Embeddings**: Deletes previous embeddings for categories: `department`, `faculty`, `course`, `hostel`, `notice`, `faq`
3.  **Generates Text Representations**: Converts structured data into natural language:
    *   **Example (Faculty)**:
        ```javascript
        const text = `Faculty: Dr. Amit Sharma, Professor in Computer Science department. 
        Qualification: Ph.D. in AI. Specialization: Machine Learning. 
        Experience: 15 years. Email: amit.sharma@vit.edu. 
        Research interests: Deep Learning, NLP, Computer Vision`;
        ```
4.  **Creates Embeddings**: Sends each text to Cohere API
5.  **Stores in MongoDB**: Saves embeddings to `embeddings` collection
6.  **Updates FAISS Index**: Adds vectors to FAISS and saves to disk
7.  **Reports Statistics**:
    ```
    ✅ Indexed 8 departments
    ✅ Indexed 45 faculty members
    ✅ Indexed 120 courses
    ✅ Indexed 6 hostels
    ✅ Indexed 15 notices
    ✅ Indexed 30 FAQs
    📊 Total items indexed: 224
    ```

**Method 2: Using the API Endpoint**

The admin panel can also trigger reindexing via:

```javascript
POST /api/admin/documents/reindex
```

This endpoint (`documentController.reindexDocuments`):
1.  Fetches all embeddings from MongoDB
2.  Clears the FAISS index
3.  Rebuilds it from scratch
4.  Saves the new index to disk

**When to Reindex**:
*   ✅ After adding/editing departments, faculty, courses, hostels, notices, or FAQs
*   ✅ After deleting documents (to clean up orphaned vectors)
*   ✅ If RAG responses seem outdated or incorrect
*   ❌ NOT needed after uploading documents (happens automatically)

---

## 8. File Upload Process (Technical Breakdown)

### Supported File Types
*   **PDF**: `.pdf` (application/pdf)
*   **Word**: `.doc`, `.docx` (application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document)
*   **Max Size**: 50 MB

### Upload Flow Diagram

```
User Selects File
       ↓
[Frontend: DocumentManager.jsx]
       ↓
FormData with file
       ↓
POST /api/admin/documents/upload
       ↓
[Middleware: multer]
  - Validates file type
  - Stores in memory (buffer)
  - Enforces 50MB limit
       ↓
[Controller: documentController.uploadDocument]
       ↓
[Service: documentExtractionService]
  - Detects file type (PDF/Word)
  - Extracts raw text
  - Chunks text (500 chars, 50 overlap)
       ↓
[Service: embeddingService]
  - Sends chunks to Cohere API
  - Receives 1024-dim vectors
       ↓
[Service: mongodbService]
  - Saves document metadata
  - Saves embeddings (bulk insert)
       ↓
[Service: faissService]
  - Adds vectors to index
  - Saves index to disk
       ↓
Response: { success: true, documentId, chunkCount }
       ↓
[Frontend: DocumentManager.jsx]
  - Shows success message
  - Refreshes document list
```

### Error Handling

**Common Errors**:
1.  **"No file uploaded"**: User didn't select a file
2.  **"Invalid file type"**: File is not PDF or Word
3.  **"File too large"**: File exceeds 50MB
4.  **"PDF appears to be empty"**: Scanned PDF without OCR (no extractable text)
5.  **"Cohere API error"**: API key invalid or rate limit exceeded
6.  **"FAISS dimension mismatch"**: Embedding dimension changed (requires reindex)

**Handling Scanned PDFs**:
*   The current system **cannot** extract text from image-based PDFs
*   **Solution**: Use OCR (Optical Character Recognition) tools like Tesseract.js before upload
*   **Future Enhancement**: Integrate OCR directly into `documentExtractionService`

---

## 9. Data Storage Architecture

### MongoDB Collections

#### 1. **departments**
```json
{
  "_id": ObjectId,
  "name": "Computer Science and Engineering",
  "code": "CSE",
  "description": "Focuses on software development, AI, and data science",
  "hod": "Dr. Rajesh Kumar",
  "programs": ["B.Tech", "M.Tech", "Ph.D."],
  "contact": "cse@vit.edu"
}
```

#### 2. **faculty**
```json
{
  "_id": ObjectId,
  "name": "Dr. Priya Sharma",
  "designation": "Associate Professor",
  "department": "CSE",
  "qualification": "Ph.D. in Machine Learning",
  "specialization": "Deep Learning, NLP",
  "experience": 12,
  "email": "priya.sharma@vit.edu",
  "researchInterests": ["Neural Networks", "Computer Vision"]
}
```

#### 3. **courses**
```json
{
  "_id": ObjectId,
  "code": "CSE301",
  "name": "Data Structures and Algorithms",
  "department": "CSE",
  "credits": 4,
  "semester": 3,
  "description": "Study of fundamental data structures...",
  "prerequisites": ["CSE101", "CSE102"],
  "syllabus": ["Arrays", "Linked Lists", "Trees", "Graphs"]
}
```

#### 4. **hostels**
```json
{
  "_id": ObjectId,
  "name": "Boys Hostel A",
  "type": "Boys",
  "capacity": 300,
  "warden": "Mr. Suresh Patil",
  "facilities": ["WiFi", "Gym", "Mess", "Laundry"],
  "fees": 110000,
  "contact": "hostel-a@vit.edu",
  "address": "VIT Campus, Bibwewadi, Pune"
}
```

#### 5. **notices**
```json
{
  "_id": ObjectId,
  "title": "Mid-Semester Exam Schedule",
  "category": "Academic",
  "priority": "High",
  "content": "Mid-semester exams will be conducted from...",
  "targetAudience": ["Students", "Faculty"],
  "publishedDate": ISODate("2024-03-01"),
  "expiryDate": ISODate("2024-03-15")
}
```

#### 6. **faqs**
```json
{
  "_id": ObjectId,
  "question": "How do I apply for a hostel?",
  "answer": "You can apply for a hostel through the student portal...",
  "category": "Hostel"
}
```

#### 7. **documents**
```json
{
  "_id": ObjectId,
  "filename": "VIT_Academic_Calendar_2024.pdf",
  "mimetype": "application/pdf",
  "size": 2048576,
  "textLength": 15000,
  "chunkCount": 30,
  "uploadedAt": ISODate("2024-03-01T10:30:00Z"),
  "status": "processed"
}
```

#### 8. **embeddings** (The Bridge Between MongoDB and FAISS)
```json
{
  "_id": ObjectId("65f1a2b3c4d5e6f7g8h9i0j1"),
  "doc_id": ObjectId("65f1a2b3c4d5e6f7g8h9i0j0"),
  "chunk_index": 0,
  "chunk": "VIT Pune was established in 1983...",
  "embedding": [0.234, -0.567, 0.891, ..., 0.123], // 1024 numbers
  "category": "uploaded_document", // or "department", "faculty", etc.
  "title": "VIT_Brochure.pdf",
  "lang": "en"
}
```

### FAISS Index Structure

**File**: `./data/rag.index` (JSON format)

```json
{
  "dimension": 1024,
  "vectors": [
    [0.234, -0.567, 0.891, ..., 0.123],
    [0.456, -0.789, 0.012, ..., 0.345],
    ...
  ],
  "ids": [
    "65f1a2b3c4d5e6f7g8h9i0j1",
    "65f1a2b3c4d5e6f7g8h9i0j2",
    ...
  ]
}
```

**How FAISS Works**:
1.  **Indexing**: Vectors are stored in a way that allows fast similarity search
2.  **Search**: When a query comes in:
    *   Query is converted to a vector (1024 numbers)
    *   FAISS calculates **cosine similarity** between query vector and all stored vectors
    *   Returns the IDs of the top K most similar vectors
3.  **Retrieval**: IDs are used to fetch the actual text chunks from MongoDB

**Cosine Similarity Formula**:
```
similarity(A, B) = (A · B) / (||A|| × ||B||)
```
*   Range: -1 to 1 (1 = identical, 0 = unrelated, -1 = opposite)
*   The system typically uses a threshold of 0.7 to filter relevant results

---

## 10. Complete Admin-to-RAG Data Flow

### Scenario: Admin Adds a New Department

**Step 1: Admin Input**
*   Admin opens `DepartmentManager.jsx`
*   Fills form:
    *   Name: "Artificial Intelligence and Data Science"
    *   Code: "AIDS"
    *   Description: "Focuses on AI, ML, and Big Data technologies"
    *   HOD: "Dr. Neha Kulkarni"
    *   Programs: ["B.Tech", "M.Tech"]
    *   Contact: "aids@vit.edu"
*   Clicks "Save"

**Step 2: Frontend Processing**
*   React validates the form
*   Sends POST request to `/api/admin/departments`
*   Request body:
    ```json
    {
      "name": "Artificial Intelligence and Data Science",
      "code": "AIDS",
      "description": "Focuses on AI, ML, and Big Data technologies",
      "hod": "Dr. Neha Kulkarni",
      "programs": ["B.Tech", "M.Tech"],
      "contact": "aids@vit.edu"
    }
    ```

**Step 3: Backend Storage**
*   `departmentController.createDepartment` receives the request
*   Calls `mongodbService.createDepartment(data)`
*   MongoDB inserts the document into `departments` collection
*   Returns: `{ _id: "65f1a2b3c4d5e6f7g8h9i0j0", ... }`

**Step 4: Manual Reindexing Required**
*   Admin runs: `node scripts/indexAdminDataToRAG.js`
*   Script fetches the new department from MongoDB
*   Generates text:
    ```
    "Department: Artificial Intelligence and Data Science (AIDS). 
    Focuses on AI, ML, and Big Data technologies. 
    Head of Department: Dr. Neha Kulkarni. 
    Programs offered: B.Tech, M.Tech. 
    Contact: aids@vit.edu"
    ```

**Step 5: Embedding Generation**
*   Text is sent to Cohere API
*   Cohere returns: `[0.123, -0.456, 0.789, ..., 0.012]` (1024 numbers)

**Step 6: Storage in Embeddings Collection**
*   MongoDB stores:
    ```json
    {
      "doc_id": "65f1a2b3c4d5e6f7g8h9i0j0",
      "chunk_index": 0,
      "chunk": "Department: Artificial Intelligence...",
      "embedding": [0.123, -0.456, ...],
      "category": "department",
      "title": "Artificial Intelligence and Data Science",
      "lang": "en"
    }
    ```

**Step 7: FAISS Indexing**
*   Vector `[0.123, -0.456, ...]` is added to FAISS
*   FAISS index is saved to `./data/rag.index`

**Step 8: Now Searchable!**
*   User asks: "Tell me about the AI department"
*   Query is converted to a vector
*   FAISS finds the AIDS department vector as the closest match
*   RAG retrieves the text and generates a response:
    > "The Artificial Intelligence and Data Science (AIDS) department at VIT Pune focuses on AI, ML, and Big Data technologies. It offers B.Tech and M.Tech programs. The Head of Department is Dr. Neha Kulkarni. You can contact them at aids@vit.edu."

---

## 11. Key Differences: Document Upload vs Admin Data

| Aspect | Document Upload | Admin Panel Data |
|--------|----------------|------------------|
| **Input Method** | File upload (PDF/Word) | Form-based entry |
| **Text Extraction** | Automated (pdf-parse, mammoth) | Manual text generation from fields |
| **Chunking** | Yes (500 chars, 50 overlap) | No (single chunk per item) |
| **Reindexing** | ✅ Automatic (real-time) | ❌ Manual (run script) |
| **Category** | `uploaded_document` | `department`, `faculty`, `course`, etc. |
| **Use Case** | Unstructured data (brochures, policies) | Structured data (databases) |
| **Update Frequency** | Occasional | Frequent |
| **Search Priority** | High (RAG prioritizes documents) | Medium |

---

## 12. Troubleshooting Guide

### Problem: "RAG is not finding my newly added department"

**Diagnosis**:
*   Data is in MongoDB but not in FAISS index

**Solution**:
```bash
node scripts/indexAdminDataToRAG.js
```

### Problem: "Uploaded PDF is not searchable"

**Diagnosis**:
*   Check if the PDF is scanned (image-based) without OCR

**Solution**:
1.  Open the PDF in a text editor
2.  If you can't copy text, it's image-based
3.  Use OCR software to convert it to a searchable PDF
4.  Re-upload

### Problem: "Cohere API error: 429 Too Many Requests"

**Diagnosis**:
*   You've exceeded the free tier rate limit (100 requests/minute)

**Solution**:
1.  Wait 1 minute and try again
2.  Upgrade to a paid Cohere plan
3.  Implement request batching in `embeddingService.js`

### Problem: "FAISS dimension mismatch"

**Diagnosis**:
*   You changed the embedding model (e.g., from `embed-english-v3.0` to `embed-multilingual-v3.0`)

**Solution**:
1.  Delete `./data/rag.index`
2.  Delete all documents from `embeddings` collection in MongoDB
3.  Re-run `indexAdminDataToRAG.js`
4.  Re-upload all documents

---

## 13. Performance Optimization Tips

### 1. **Batch Embedding Generation**
Instead of generating embeddings one-by-one, batch them:

```javascript
// Current (Slow)
for (const chunk of chunks) {
  const embedding = await embeddingService.generateEmbedding(chunk);
}

// Optimized (Fast)
const embeddings = await embeddingService.generateEmbeddings(chunks); // Batch API call
```

### 2. **Incremental Indexing**
Instead of clearing and rebuilding the entire FAISS index, only add/remove changed items:

```javascript
// Add only new embeddings
await faissService.addVectors(newEmbeddings, newIds);
await faissService.saveIndex();
```

### 3. **Caching**
Cache frequently accessed data (e.g., department list) in Redis to reduce MongoDB queries.

### 4. **Lazy Loading**
Don't load the entire FAISS index into memory on startup. Load it only when the first query arrives.

---

## 14. Future Enhancements

### 1. **Real-Time Auto-Reindexing**
*   Use MongoDB Change Streams to detect when admin data is modified
*   Automatically trigger reindexing without manual script execution

### 2. **OCR Integration**
*   Add Tesseract.js to extract text from scanned PDFs
*   Support image uploads (JPG, PNG) for text extraction

### 3. **Multilingual Embeddings**
*   Switch to `embed-multilingual-v3.0` to support Hindi, Marathi, etc.
*   Store language-specific embeddings for better cross-lingual search

### 4. **Semantic Deduplication**
*   Detect when two documents contain similar information
*   Prevent redundant vectors in FAISS to save memory

### 5. **Admin Panel Analytics**
*   Show which documents/data are most frequently retrieved
*   Identify gaps in the knowledge base (unanswered queries)

### 6. **Version Control for Documents**
*   Keep history of document uploads
*   Allow rollback to previous versions

### 7. **Hybrid Search Enhancement**
*   Combine FAISS (semantic) with Elasticsearch (keyword) for best results
*   Use BM25 algorithm for keyword ranking

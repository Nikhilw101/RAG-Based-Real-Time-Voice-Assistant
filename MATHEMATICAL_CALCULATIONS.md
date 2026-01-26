# Mathematical Calculations & Algorithms

## Complete Technical Documentation of All Calculations in VIT Pune Voice Assistant

This document explains every mathematical operation, algorithm, and formula used in the system with direct symbols and step-by-step breakdowns.

---

## Table of Contents

1. [Vector Embeddings & Dimensionality](#1-vector-embeddings--dimensionality)
2. [Cosine Similarity Calculation](#2-cosine-similarity-calculation)
3. [Text Chunking Algorithm](#3-text-chunking-algorithm)
4. [FAISS Vector Search](#4-faiss-vector-search)
5. [RAG Scoring & Ranking](#5-rag-scoring--ranking)
6. [Performance Metrics](#6-performance-metrics)
7. [Rate Limiting Calculations](#7-rate-limiting-calculations)

---

## 1. Vector Embeddings & Dimensionality

### 1.1 Embedding Generation

**Input**: Text string `T`  
**Output**: Vector `V` ∈ ℝ^d where d = 1024

**Process**:
```
T → Cohere API (embed-english-v3.0) → V = [v₁, v₂, v₃, ..., v₁₀₂₄]
```

**Example**:
```
Input: "Computer Science Department"
Output: V = [0.234, -0.567, 0.891, ..., 0.123] (1024 dimensions)
```

### 1.2 Vector Normalization

**Formula**:
```
V̂ = V / ||V||₂
```

Where:
- `V̂` = Normalized vector
- `||V||₂` = L2 norm (Euclidean norm)

**L2 Norm Calculation**:
```
||V||₂ = √(v₁² + v₂² + v₃² + ... + v₁₀₂₄²)
```

**Step-by-Step Example**:
```
Given: V = [0.5, 0.3, 0.2]

Step 1: Calculate squares
0.5² = 0.25
0.3² = 0.09
0.2² = 0.04

Step 2: Sum the squares
Sum = 0.25 + 0.09 + 0.04 = 0.38

Step 3: Take square root
||V||₂ = √0.38 = 0.6164

Step 4: Normalize each component
V̂ = [0.5/0.6164, 0.3/0.6164, 0.2/0.6164]
V̂ = [0.811, 0.487, 0.324]
```

---

## 2. Cosine Similarity Calculation

### 2.1 Core Formula

**Cosine Similarity** between two vectors A and B:

```
cos(θ) = (A · B) / (||A||₂ × ||B||₂)
```

**Expanded Form**:
```
         a₁b₁ + a₂b₂ + a₃b₃ + ... + aₙbₙ
cos(θ) = ─────────────────────────────────────────────────
         √(a₁² + a₂² + ... + aₙ²) × √(b₁² + b₂² + ... + bₙ²)
```

### 2.2 Implementation in Code

**File**: `services/faissService.js`

```javascript
calculateSimilarity(vecA, vecB) {
    let dotProduct = 0.0;      // A · B
    let normA = 0.0;           // ||A||²
    let normB = 0.0;           // ||B||²

    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];    // Σ(aᵢ × bᵢ)
        normA += vecA[i] * vecA[i];         // Σ(aᵢ²)
        normB += vecB[i] * vecB[i];         // Σ(bᵢ²)
    }

    if (normA === 0 || normB === 0) return 0;
    
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
```

### 2.3 Step-by-Step Example

**Given**:
- Vector A = [1, 2, 3]
- Vector B = [4, 5, 6]

**Step 1: Calculate Dot Product (A · B)**
```
A · B = (1 × 4) + (2 × 5) + (3 × 6)
      = 4 + 10 + 18
      = 32
```

**Step 2: Calculate ||A||₂**
```
||A||₂² = 1² + 2² + 3²
        = 1 + 4 + 9
        = 14

||A||₂ = √14 = 3.742
```

**Step 3: Calculate ||B||₂**
```
||B||₂² = 4² + 5² + 6²
        = 16 + 25 + 36
        = 77

||B||₂ = √77 = 8.775
```

**Step 4: Calculate Cosine Similarity**
```
cos(θ) = 32 / (3.742 × 8.775)
       = 32 / 32.835
       = 0.9746
```

**Interpretation**:
- `cos(θ) = 1.0` → Vectors are identical
- `cos(θ) = 0.9746` → Vectors are very similar (97.46% similar)
- `cos(θ) = 0.0` → Vectors are orthogonal (unrelated)
- `cos(θ) = -1.0` → Vectors are opposite

### 2.4 Similarity Threshold

**In RAG System**:
```
Relevant if: cos(θ) ≥ 0.7
```

**Relevance Scale**:
- `0.9 - 1.0` → Highly relevant
- `0.7 - 0.9` → Moderately relevant
- `0.5 - 0.7` → Weakly relevant
- `< 0.5` → Not relevant (filtered out)

---

## 3. Text Chunking Algorithm

### 3.1 Chunking Parameters

**File**: `services/documentExtractionService.js`

**Constants**:
```
CHUNK_SIZE = 500 characters
OVERLAP = 50 characters
```

### 3.2 Chunking Formula

**For text of length L**:

**Number of chunks**:
```
n = ⌈(L - OVERLAP) / (CHUNK_SIZE - OVERLAP)⌉
```

Where `⌈x⌉` is the ceiling function (round up).

**Chunk boundaries**:
```
Chunk i: [start_i, end_i]

start_i = i × (CHUNK_SIZE - OVERLAP)
end_i = min(start_i + CHUNK_SIZE, L)
```

### 3.3 Step-by-Step Example

**Given**:
- Text length L = 1200 characters
- CHUNK_SIZE = 500
- OVERLAP = 50

**Step 1: Calculate number of chunks**
```
n = ⌈(1200 - 50) / (500 - 50)⌉
  = ⌈1150 / 450⌉
  = ⌈2.556⌉
  = 3 chunks
```

**Step 2: Calculate chunk boundaries**

**Chunk 0**:
```
start₀ = 0 × (500 - 50) = 0
end₀ = min(0 + 500, 1200) = 500
Text[0:500]
```

**Chunk 1**:
```
start₁ = 1 × (500 - 50) = 450
end₁ = min(450 + 500, 1200) = 950
Text[450:950]
```

**Chunk 2**:
```
start₂ = 2 × (500 - 50) = 900
end₂ = min(900 + 500, 1200) = 1200
Text[900:1200]
```

**Overlap Visualization**:
```
Chunk 0: [0 ─────────────────────── 500]
Chunk 1:                  [450 ─────────────────────── 950]
Chunk 2:                                    [900 ──────── 1200]
         
         Overlap 50 chars ↑         Overlap 50 chars ↑
```

### 3.4 Why Overlap?

**Purpose**: Preserve context across chunk boundaries

**Example**:
```
Original: "...Computer Science department offers B.Tech programs in AI and Machine Learning..."

Without Overlap:
Chunk 1: "...Computer Science department offers B.Tech"
Chunk 2: "programs in AI and Machine Learning..."
❌ Context lost: "B.Tech" separated from "programs"

With Overlap (50 chars):
Chunk 1: "...Computer Science department offers B.Tech programs"
Chunk 2: "B.Tech programs in AI and Machine Learning..."
✅ Context preserved: "B.Tech programs" appears in both
```

---

## 4. FAISS Vector Search

### 4.1 Brute Force Search Algorithm

**File**: `services/faissService.js`

**Input**:
- Query vector: `Q` ∈ ℝ^1024
- Database vectors: `D = {V₁, V₂, V₃, ..., Vₙ}`
- Top-k results: `k = 3`

**Algorithm**:
```
1. For each vector Vᵢ in database D:
   2. Calculate similarity: sᵢ = cos(Q, Vᵢ)
   3. Store (i, sᵢ) in results array

4. Sort results by sᵢ in descending order
5. Return top k results
```

### 4.2 Time Complexity

**Similarity Calculation**:
```
O(d) where d = 1024 (vector dimension)
```

**Total Search**:
```
O(n × d) where n = number of vectors in database
```

**Example**:
- Database size: n = 1000 vectors
- Dimension: d = 1024
- Operations: 1000 × 1024 = 1,024,000 multiplications

### 4.3 Search Implementation

```javascript
async search(queryVector, k = 3) {
    const query = new Float32Array(queryVector);
    const scores = [];

    // O(n × d) - Calculate similarity for all vectors
    for (let i = 0; i < this.vectors.length; i++) {
        const score = this.calculateSimilarity(query, this.vectors[i]);
        scores.push({ id: this.ids[i], score });
    }

    // O(n log n) - Sort by score
    return scores
        .sort((a, b) => b.score - a.score)  // Descending order
        .slice(0, k);                        // Top k results
}
```

### 4.4 Example Search

**Given**:
- Query: "Computer Science courses"
- Query vector: Q = [0.1, 0.2, ..., 0.9]
- Database: 100 vectors
- k = 3

**Process**:
```
Step 1: Calculate similarities
V₁: cos(Q, V₁) = 0.95  ← Highest
V₂: cos(Q, V₂) = 0.82
V₃: cos(Q, V₃) = 0.91
V₄: cos(Q, V₄) = 0.65
...
V₁₀₀: cos(Q, V₁₀₀) = 0.45

Step 2: Sort descending
[0.95, 0.91, 0.82, 0.65, ..., 0.45]

Step 3: Return top 3
Results: [
  { id: "V₁", score: 0.95 },
  { id: "V₃", score: 0.91 },
  { id: "V₂", score: 0.82 }
]
```

---

## 5. RAG Scoring & Ranking

### 5.1 Hybrid Search Scoring

**File**: `services/geminiRagService.js`

**Combined Score**:
```
Final_Score = α × Vector_Score + β × Keyword_Score
```

Where:
- `α = 0.7` (weight for vector similarity)
- `β = 0.3` (weight for keyword matching)
- `α + β = 1.0`

### 5.2 Keyword Matching Score

**Exact Match**:
```
Keyword_Score = (Matches / Total_Keywords) × 100
```

**Example**:
```
Query: "Computer Science fees"
Keywords: ["computer", "science", "fees"]

Document 1: "Computer Science department fees are ₹6.24 lakhs"
Matches: 3/3 = 100%

Document 2: "Engineering fees vary by department"
Matches: 1/3 = 33.3%
```

### 5.3 Final Ranking Formula

**For each document**:
```
Score = 0.7 × cos(Q, D) + 0.3 × (Keyword_Matches / Total_Keywords)
```

**Example Calculation**:

**Document A**:
```
Vector similarity: 0.85
Keyword match: 3/3 = 1.0

Score_A = 0.7 × 0.85 + 0.3 × 1.0
        = 0.595 + 0.3
        = 0.895
```

**Document B**:
```
Vector similarity: 0.92
Keyword match: 1/3 = 0.333

Score_B = 0.7 × 0.92 + 0.3 × 0.333
        = 0.644 + 0.1
        = 0.744
```

**Result**: Document A ranks higher (0.895 > 0.744) despite lower vector similarity, because of perfect keyword match.

---

## 6. Performance Metrics

### 6.1 Response Time Calculation

**Total Response Time**:
```
T_total = T_stt + T_embedding + T_search + T_llm + T_tts
```

Where:
- `T_stt` = Speech-to-Text time (Whisper)
- `T_embedding` = Embedding generation time (Cohere)
- `T_search` = FAISS vector search time
- `T_llm` = LLM response generation time (Gemini)
- `T_tts` = Text-to-Speech time (ElevenLabs)

### 6.2 Typical Timings

```
T_stt       ≈ 500-1000 ms   (0.5-1.0 s)
T_embedding ≈ 200-500 ms    (0.2-0.5 s)
T_search    ≈ 50-100 ms     (0.05-0.1 s)
T_llm       ≈ 1000-2000 ms  (1.0-2.0 s)
T_tts       ≈ 500-1000 ms   (0.5-1.0 s)
────────────────────────────────────────
T_total     ≈ 2250-4600 ms  (2.25-4.6 s)
```

### 6.3 Average Response Time

**Formula**:
```
T_avg = (Σ T_i) / n
```

Where:
- `T_i` = Response time for query i
- `n` = Total number of queries

**Example**:
```
Query 1: 2.5s
Query 2: 3.2s
Query 3: 2.8s
Query 4: 4.1s
Query 5: 2.9s

T_avg = (2.5 + 3.2 + 2.8 + 4.1 + 2.9) / 5
      = 15.5 / 5
      = 3.1 seconds
```

### 6.4 Percentile Calculation

**P95 (95th Percentile)**:
```
1. Sort all response times: [T₁, T₂, ..., Tₙ]
2. Calculate index: i = ⌈0.95 × n⌉
3. P95 = T_i
```

**Example**:
```
Response times (sorted): [2.1, 2.3, 2.5, 2.8, 3.0, 3.2, 3.5, 4.0, 4.2, 5.0]
n = 10

P95 index = ⌈0.95 × 10⌉ = ⌈9.5⌉ = 10
P95 = T₁₀ = 5.0 seconds

Interpretation: 95% of queries complete in ≤ 5.0 seconds
```

---

## 7. Rate Limiting Calculations

### 7.1 Token Bucket Algorithm

**File**: `middleware/rateLimiter.js`

**Parameters**:
```
Bucket_Size = 100 requests
Refill_Rate = 10 requests per minute
```

**Formula**:
```
Tokens_Available(t) = min(Bucket_Size, Tokens(t-1) + Refill_Rate × Δt)
```

Where:
- `Δt` = Time elapsed since last request (in minutes)

### 7.2 Example Calculation

**Initial State**:
```
t₀: Tokens = 100 (full bucket)
```

**After 5 requests**:
```
t₁: Tokens = 100 - 5 = 95
```

**After 30 seconds (0.5 minutes)**:
```
Refill = 10 × 0.5 = 5 tokens
t₂: Tokens = min(100, 95 + 5) = 100
```

**After 50 rapid requests**:
```
t₃: Tokens = 100 - 50 = 50
```

**After 3 minutes**:
```
Refill = 10 × 3 = 30 tokens
t₄: Tokens = min(100, 50 + 30) = 80
```

### 7.3 Request Rejection

**Condition**:
```
If Tokens_Available < 1:
    Reject request with 429 (Too Many Requests)
    Wait_Time = (1 - Tokens_Available) / Refill_Rate
```

**Example**:
```
Tokens = 0
Refill_Rate = 10 per minute

Wait_Time = (1 - 0) / 10
          = 0.1 minutes
          = 6 seconds
```

---

## 8. Embedding Storage Efficiency

### 8.1 Memory Calculation

**Single Vector**:
```
Size = 1024 dimensions × 4 bytes (Float32)
     = 4096 bytes
     = 4 KB
```

**Database Size**:
```
For n vectors:
Total_Size = n × 4 KB
```

**Example**:
```
1,000 vectors:   1000 × 4 KB = 4 MB
10,000 vectors:  10000 × 4 KB = 40 MB
100,000 vectors: 100000 × 4 KB = 400 MB
```

### 8.2 Compression Ratio

**Original Text vs Embedding**:
```
Text: "Computer Science Department" (27 characters)
Text size: 27 bytes

Embedding: 1024 floats
Embedding size: 4096 bytes

Ratio = 4096 / 27 ≈ 151.7×
```

**Interpretation**: Embeddings are ~150× larger than original text, but enable semantic search.

---

## 9. Accuracy Metrics

### 9.1 Precision

**Formula**:
```
Precision = True_Positives / (True_Positives + False_Positives)
```

**Example**:
```
Retrieved: 10 documents
Relevant: 7 documents
Irrelevant: 3 documents

Precision = 7 / (7 + 3) = 0.7 = 70%
```

### 9.2 Recall

**Formula**:
```
Recall = True_Positives / (True_Positives + False_Negatives)
```

**Example**:
```
Total relevant in database: 12 documents
Retrieved relevant: 7 documents
Missed relevant: 5 documents

Recall = 7 / (7 + 5) = 0.583 = 58.3%
```

### 9.3 F1 Score

**Formula**:
```
F1 = 2 × (Precision × Recall) / (Precision + Recall)
```

**Example**:
```
Precision = 0.7
Recall = 0.583

F1 = 2 × (0.7 × 0.583) / (0.7 + 0.583)
   = 2 × 0.4081 / 1.283
   = 0.8162 / 1.283
   = 0.636 = 63.6%
```

---

## 10. Summary of Key Formulas

### Vector Operations
```
1. Cosine Similarity:     cos(θ) = (A · B) / (||A|| × ||B||)
2. L2 Norm:              ||V|| = √(v₁² + v₂² + ... + vₙ²)
3. Dot Product:          A · B = Σ(aᵢ × bᵢ)
```

### Search & Ranking
```
4. Hybrid Score:         S = 0.7 × Vector_Score + 0.3 × Keyword_Score
5. Chunk Count:          n = ⌈(L - OVERLAP) / (CHUNK_SIZE - OVERLAP)⌉
6. Chunk Boundary:       start_i = i × (CHUNK_SIZE - OVERLAP)
```

### Performance
```
7. Average Time:         T_avg = Σ(T_i) / n
8. Memory Size:          Size = n × 1024 × 4 bytes
9. F1 Score:            F1 = 2 × (P × R) / (P + R)
```

---

## 11. Practical Examples

### Example 1: Complete Query Processing

**Query**: "What are the Computer Science fees?"

**Step 1: Embedding Generation**
```
Input: "What are the Computer Science fees?"
Output: Q = [0.12, -0.34, 0.56, ..., 0.89] (1024 dims)
Time: 300ms
```

**Step 2: Vector Search**
```
Calculate cos(Q, V_i) for all 1000 vectors
Top 3 results:
  V₄₂₃: 0.92 (CS department info)
  V₁₈₇: 0.88 (Fee structure FAQ)
  V₆₅₄: 0.85 (B.Tech fees)
Time: 80ms
```

**Step 3: Keyword Boost**
```
V₄₂₃: 0.7 × 0.92 + 0.3 × 0.67 = 0.845
V₁₈₇: 0.7 × 0.88 + 0.3 × 1.00 = 0.916 ← Winner
V₆₅₄: 0.7 × 0.85 + 0.3 × 0.33 = 0.694
```

**Step 4: LLM Generation**
```
Context: Top 3 documents
Response: "The B.Tech fees for Computer Science at VIT Pune are ₹6.24 lakhs per year..."
Time: 1500ms
```

**Total Time**: 300 + 80 + 1500 = 1880ms ≈ 1.9 seconds

---

## 12. Optimization Techniques

### 12.1 Batch Processing

**Single Embedding**:
```
Time per embedding: 200ms
For 10 chunks: 10 × 200ms = 2000ms
```

**Batch Embedding**:
```
Time for 10 chunks: 500ms (API batching)
Speedup: 2000 / 500 = 4× faster
```

### 12.2 Caching

**Cache Hit Rate**:
```
Hit_Rate = Cache_Hits / Total_Requests
```

**Time Saved**:
```
Saved_Time = Hit_Rate × (T_original - T_cache)
```

**Example**:
```
Hit_Rate = 0.3 (30%)
T_original = 2000ms
T_cache = 100ms

Saved_Time = 0.3 × (2000 - 100) = 570ms per request
```

---

**Last Updated**: December 3, 2024  
**Version**: 1.0  
**Project**: VIT Pune Voice Assistant

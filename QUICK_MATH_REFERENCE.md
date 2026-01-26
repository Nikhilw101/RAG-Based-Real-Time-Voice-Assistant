# 🧮 Quick Math Reference - VIT Pune Voice Assistant

## Essential Formulas at a Glance

---

## 1️⃣ Cosine Similarity (Core Algorithm)

```
         A · B
cos(θ) = ─────────
         ||A|| ||B||
```

**Expanded**:
```
         a₁b₁ + a₂b₂ + ... + aₙbₙ
cos(θ) = ──────────────────────────────────
         √(a₁² + a₂² + ...) × √(b₁² + b₂² + ...)
```

**Range**: -1 to 1  
**Threshold**: ≥ 0.7 for relevance

---

## 2️⃣ Vector Norm (L2)

```
||V|| = √(v₁² + v₂² + v₃² + ... + vₙ²)
```

**For 1024 dimensions**:
```
||V|| = √(Σᵢ₌₁¹⁰²⁴ vᵢ²)
```

---

## 3️⃣ Text Chunking

```
Number of chunks: n = ⌈(L - OVERLAP) / (CHUNK_SIZE - OVERLAP)⌉

Chunk i boundaries:
  start_i = i × (CHUNK_SIZE - OVERLAP)
  end_i = min(start_i + CHUNK_SIZE, L)
```

**Default Values**:
- CHUNK_SIZE = 500 chars
- OVERLAP = 50 chars

---

## 4️⃣ Hybrid RAG Scoring

```
Final_Score = 0.7 × Vector_Similarity + 0.3 × Keyword_Match
```

**Where**:
```
Keyword_Match = Matched_Keywords / Total_Keywords
```

---

## 5️⃣ Performance Metrics

### Response Time
```
T_total = T_stt + T_embedding + T_search + T_llm + T_tts
```

### Average
```
T_avg = Σ(T_i) / n
```

### 95th Percentile
```
P95 = T_sorted[⌈0.95 × n⌉]
```

---

## 6️⃣ Accuracy Metrics

### Precision
```
P = TP / (TP + FP)
```

### Recall
```
R = TP / (TP + FN)
```

### F1 Score
```
F1 = 2 × (P × R) / (P + R)
```

---

## 7️⃣ Memory Calculation

```
Single Vector: 1024 × 4 bytes = 4 KB

Total Database: n vectors × 4 KB
```

**Examples**:
- 1,000 vectors = 4 MB
- 10,000 vectors = 40 MB
- 100,000 vectors = 400 MB

---

## 8️⃣ Rate Limiting

```
Tokens(t) = min(Bucket_Size, Tokens(t-1) + Refill_Rate × Δt)

Wait_Time = (1 - Tokens) / Refill_Rate
```

---

## 📊 Quick Example

**Query**: "Computer Science fees"

**Vector Similarity**: 0.88  
**Keyword Match**: 3/3 = 1.0

**Final Score**:
```
S = 0.7 × 0.88 + 0.3 × 1.0
  = 0.616 + 0.3
  = 0.916
```

**Interpretation**: 91.6% match → Highly relevant ✅

---

## 🎯 Key Numbers to Remember

| Metric | Value |
|--------|-------|
| Vector Dimension | 1024 |
| Similarity Threshold | 0.7 |
| Chunk Size | 500 chars |
| Chunk Overlap | 50 chars |
| Vector Weight | 0.7 (70%) |
| Keyword Weight | 0.3 (30%) |
| Top-K Results | 3-5 |
| Avg Response Time | 2-4 seconds |

---

**See `MATHEMATICAL_CALCULATIONS.md` for detailed explanations and step-by-step examples.**

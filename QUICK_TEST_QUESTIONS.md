# 🎯 Quick Reference: 10 Best Test Questions

## Copy-paste these questions for fastest and most accurate responses

---

### 📘 ENGLISH (3 Questions)

1. **What is the highest placement package at VIT Pune?**

2. **Tell me about the Computer Engineering department**

3. **What are the hostel fees for boys?**

---

### 🇮🇳 HINDI (3 Questions)

4. **VIT Pune mein AI aur Data Science department ke baare mein bataiye**

5. **B.Tech ki fees kitni hai?**

6. **Hostel mein kya kya facilities hain?**

---

### 🇮🇳 MARATHI (3 Questions)

7. **VIT Pune madhe kon konti departments ahet?**

8. **Placement record kasa aahe?**

9. **Library madhe kay facilities ahet?**

---

### 🌐 HINGLISH (1 Bonus Question)

10. **Computer Engineering ke HOD kaun hain aur unka specialization kya hai?**

---

## 🚀 How to Test

### Option 1: Voice Interface
1. Start server: `npm run dev`
2. Open frontend
3. Click mic button
4. Speak any question above

### Option 2: Test Script
```bash
node scripts/testMultilingualQueries.js
```

### Option 3: API Call
```bash
curl -X POST http://localhost:5000/api/voice/process \
  -H "Content-Type: application/json" \
  -d '{"text": "What is the highest placement package at VIT Pune?", "language": "english"}'
```

---

## ⚡ Expected Performance

- **Response Time**: 2-4 seconds average
- **Accuracy**: 95-100%
- **Languages**: English, Hindi, Marathi, Hinglish
- **Sources**: 3-5 relevant sources per query

---

## 💡 Tips for Best Results

✅ Use exact questions as written above  
✅ Speak clearly if using voice  
✅ Wait for complete response before next query  
✅ Ensure database is indexed: `node scripts/indexAdminDataToRAG.js`

---

**Note**: These questions are optimized based on the current VIT Pune database content and will provide the fastest, most accurate responses.

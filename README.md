# SadhanaX — AI Interview Preparation Platform

Pink & white modern UI | RAG-powered | Voice interaction | Real-time scoring | Observability dashboard

---

## Stack

- **Frontend**: React 19 + Vite + Tailwind CSS + Framer Motion
- **Backend**: FastAPI + Motor (async MongoDB)
- **AI**: LangChain + Groq (llama-3.1-8b-instant)
- **RAG**: FAISS + HuggingFace sentence-transformers
- **Auth**: JWT (python-jose + passlib bcrypt)
- **DB**: MongoDB Atlas

---

## Quick Start

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

Backend runs at: http://localhost:8080  
API docs: http://localhost:8080/docs

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:5173

---

## Environment Variables

`backend/.env` (already configured):

```
GROQ_API_KEY=your_groq_api_key
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=supersecretkeyforinterviewsadhanax
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

---

## Features

| Feature | Status |
|---|---|
| JWT Auth (Register/Login) | ✅ |
| Resume Upload (PDF/DOCX) | ✅ |
| RAG Pipeline (FAISS + embeddings) | ✅ |
| Resume-Based Interview Mode | ✅ |
| Practice Mode (Topic + Level) | ✅ |
| LLaMA 3.1 via Groq | ✅ |
| Per-answer scoring (Tech + Comm) | ✅ |
| Final evaluation report | ✅ |
| Voice Input (Web Speech API) | ✅ |
| Text-to-Speech output | ✅ |
| Observability Dashboard | ✅ |
| Q&A Log with expandable view | ✅ |
| RAG chunk transparency | ✅ |
| Interview history | ✅ |
| Responsive (mobile + web) | ✅ |

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login, get JWT |
| GET | /api/auth/me | Get current user |
| POST | /api/resume/upload | Upload PDF/DOCX resume |
| GET | /api/resume/status | Check resume status |
| POST | /api/interview/start | Start interview session |
| POST | /api/interview/answer | Submit answer, get next question |
| GET | /api/interview/history | List past interviews |
| GET | /api/interview/results/{id} | Get evaluation results |
| GET | /api/interview/observability/{id} | Get RAG logs + Q&A trace |
# SadanaX

import os
os.environ["HF_HOME"] = "./hf_cache"

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api import auth, resume, interview, jobs
from utils.db import client, DB_NAME
import uvicorn

app = FastAPI(title="SadhanaX - AI Interview Platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(resume.router, prefix="/api/resume", tags=["resume"])
app.include_router(interview.router, prefix="/api/interview", tags=["interview"])
app.include_router(jobs.router, prefix="/api/jobs", tags=["jobs"])

@app.on_event("startup")
async def startup_db():
    try:
        await client.server_info()
        db = client[DB_NAME]
        collections = await db.list_collection_names()
        print(f"✅ MongoDB connected | DB: {DB_NAME} | Collections: {collections}")
    except Exception as e:
        print(f"❌ MongoDB connection failed: {e}")

@app.get("/")
async def root():
    return {"message": "SadhanaX API running", "port": 8016}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8016, reload=True)

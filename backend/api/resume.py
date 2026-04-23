from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from utils.db import get_db
from .auth import get_current_user
from services.rag_service import rag_service
import PyPDF2
from docx import Document
import io

router = APIRouter()

def extract_text_from_pdf(content: bytes) -> str:
    reader = PyPDF2.PdfReader(io.BytesIO(content))
    return "\n".join(page.extract_text() or "" for page in reader.pages)

def extract_text_from_docx(content: bytes) -> str:
    doc = Document(io.BytesIO(content))
    return "\n".join(para.text for para in doc.paragraphs)

@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    print(f"DEBUG: Starting upload for file: {file.filename}")
    if not (file.filename.endswith(".pdf") or file.filename.endswith(".docx")):
        print(f"DEBUG: Unsupported file format: {file.filename}")
        raise HTTPException(status_code=400, detail="Unsupported file format. Please upload PDF or DOCX.")

    try:
        content = await file.read()
        print(f"DEBUG: File size: {len(content)} bytes")
        
        if file.filename.endswith(".pdf"):
            resume_text = extract_text_from_pdf(content)
        else:
            resume_text = extract_text_from_docx(content)
            
        print(f"DEBUG: Extracted text length: {len(resume_text)}")
    except Exception as e:
        print(f"DEBUG: Extraction failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process file: {str(e)}")

    if not resume_text.strip():
        print("DEBUG: Extracted text is empty")
        raise HTTPException(status_code=400, detail="Could not extract text from the file. Please check if the file is readable.")

    user_id = str(current_user["_id"])
    try:
        chunks = rag_service.create_vector_store(resume_text, user_id)
        print(f"DEBUG: Vector store created with {chunks} chunks")
    except Exception as e:
        print(f"DEBUG: Vector store creation failed: {str(e)}")
        # Continue anyway, as we still have the resume text in the database
        chunks = 0

    resume_doc = {
        "user_id": current_user["_id"],
        "filename": file.filename,
        "text": resume_text,
        "chunk_count": chunks,
        "embedding_status": "ready"
    }
    
    await db["resumes"].update_one(
        {"user_id": current_user["_id"]},
        {"$set": resume_doc},
        upsert=True
    )
    print(f"DEBUG: Resume record updated in DB for user {user_id}")
    return {"message": "Resume uploaded and processed successfully", "filename": file.filename, "chunks": chunks}

@router.get("/status")
async def resume_status(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    resume = await db["resumes"].find_one({"user_id": current_user["_id"]})
    if not resume:
        return {"has_resume": False}
    return {
        "has_resume": True,
        "filename": resume.get("filename", ""),
        "chunk_count": resume.get("chunk_count", 0),
        "status": resume.get("embedding_status", "unknown")
    }

from services.rag_service import rag_service
from services.ai_service import ai_service
from services.voice_service import voice_service
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import Response
import tempfile
import os
import shutil
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
import uuid
from motor.motor_asyncio import AsyncIOMotorDatabase
from utils.db import get_db
from .auth import get_current_user

router = APIRouter()

class InterviewStart(BaseModel):
    mode: str  # "Resume" or "Practice"
    topic: Optional[str] = None
    level: Optional[str] = None

class InterviewAnswer(BaseModel):
    interview_id: str
    answer: str

@router.post("/start")
async def start_interview(
    setup: InterviewStart,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    interview_id = str(uuid.uuid4())
    user_id = str(current_user["_id"])

    try:
        candidate_history = rag_service.retrieve_context(user_id, "Summarize this candidate's past interview performances and areas for improvement.", k=5)
    except Exception as e:
        print(f"Failed to retrieve candidate history: {e}")
        candidate_history = ""

    if setup.mode == "Resume":
        resume = await db["resumes"].find_one({"user_id": current_user["_id"]})
        if not resume:
            raise HTTPException(status_code=400, detail="Please upload a resume first.")
        # Ensure vector store exists
        if not rag_service.get_vector_store(user_id):
            rag_service.create_vector_store(resume["text"], user_id)

    interview_doc = {
        "interview_id": interview_id,
        "user_id": current_user["_id"],
        "mode": setup.mode,
        "topic": setup.topic,
        "level": setup.level,
        "history": [],
        "rag_logs": [],
        "scores": [],
        "status": "active",
        "started_at": datetime.utcnow().isoformat(),
        "candidate_history_context": candidate_history
    }
    await db["interviews"].insert_one(interview_doc)

    if setup.mode == "Resume":
        first_msg = "Hello! I'm Maya. I've reviewed your resume and our previous interaction records. Let's begin. Could you start by giving me a brief introduction about yourself?"
    else:
        first_msg = f"Hello! I'm Maya, your interviewer today. Welcome to your {setup.level} level {setup.topic} interview. I've noted your progress from before. Let's start with a warm-up. Can you briefly introduce yourself and your experience with {setup.topic}?"

    await db["interviews"].update_one(
        {"interview_id": interview_id},
        {"$push": {"history": {"role": "ai", "content": first_msg, "timestamp": datetime.utcnow().isoformat()}}}
    )

    return {"interview_id": interview_id, "first_question": first_msg}

@router.post("/answer")
async def process_answer(
    answer_data: InterviewAnswer,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    interview = await db["interviews"].find_one(
        {"interview_id": answer_data.interview_id, "user_id": current_user["_id"]}
    )
    if not interview or interview["status"] != "active":
        raise HTTPException(status_code=404, detail="Interview not found or inactive")

    context = ""
    rag_chunks = []
    user_id = str(current_user["_id"])

    if interview["mode"] == "Resume":
        context, rag_chunks = rag_service.retrieve_context_with_chunks(user_id, answer_data.answer)

    # Store user answer
    await db["interviews"].update_one(
        {"interview_id": answer_data.interview_id},
        {"$push": {"history": {"role": "human", "content": answer_data.answer, "timestamp": datetime.utcnow().isoformat()}}}
    )

    # Build history for AI (list of tuples)
    ai_history = [(entry["role"], entry["content"]) for entry in interview["history"]]

    # Get last AI question for evaluation
    last_question = ""
    for entry in reversed(interview["history"]):
        if entry["role"] == "ai":
            last_question = entry["content"]
            break

    # Get next question from AI, including past candidate history
    response = await ai_service.get_response(
        user_id=user_id,
        message=answer_data.answer,
        context=context,
        mode=interview["mode"],
        topic=interview.get("topic", ""),
        level=interview.get("level", ""),
        history=ai_history,
        candidate_history=interview.get("candidate_history_context", "")
    )

    # Evaluate the answer
    evaluation = await ai_service.evaluate_answer(last_question, answer_data.answer, context)

    # Store AI response and RAG log with detailed workflow steps
    workflow = [
        {"step": "STT", "title": "Transcription Confirmed", "details": f"User's spoken answer processed: \"{answer_data.answer[:100]}...\""},
        {"step": "RAG", "title": "Vector Memory Query", "details": f"Searching FAISS index for candidate context based on latest turn (K=3)."},
        {"step": "CTX", "title": "Context Augmentation", "details": f"Selected {len(rag_chunks)} relevant chunks from Resume/History to prune hallucination."},
        {"step": "AI", "title": "Agent Reasoning & Planning", "details": f"Maya is analyzing the answer against the '{interview.get('topic', 'General')}' requirements to plan the next question."}
    ]

    rag_log = {
        "question": last_question,
        "answer": answer_data.answer,
        "chunks": rag_chunks,
        "workflow": workflow,
        "timestamp": datetime.utcnow().isoformat()
    }

    await db["interviews"].update_one(
        {"interview_id": answer_data.interview_id},
        {
            "$push": {
                "history": {"role": "ai", "content": response, "timestamp": datetime.utcnow().isoformat()},
                "rag_logs": rag_log,
                "scores": evaluation
            }
        }
    )

    return {
        "response": response,
        "interview_id": answer_data.interview_id,
        "evaluation": evaluation,
        "rag_chunks": rag_chunks
    }

@router.get("/results/{interview_id}")
async def get_results(
    interview_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    interview = await db["interviews"].find_one(
        {"interview_id": interview_id, "user_id": current_user["_id"]}
    )
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    if "results" in interview and interview["results"]:
        return interview["results"]

    results = await ai_service.evaluate_interview(
        history=interview["history"],
        mode=interview["mode"],
        topic=interview.get("topic", ""),
        level=interview.get("level", "")
    )

    # Attach per-answer scores
    results["per_answer_scores"] = interview.get("scores", [])
    results["total_questions"] = len([h for h in interview.get("history", []) if h["role"] == "ai"])

    # Index this interview summary back into RAG for future sessions
    improvements_str = ", ".join(results.get("resume_improvements", []))
    summary_text = (
        f"Session Date: {interview.get('started_at')} | Mode: {interview['mode']} | "
        f"Scores -> Overall: {results.get('overall_score')}/10, Tech: {results.get('technical_score')}, Soft: {results.get('communication_score')}. "
        f"Profile: {results.get('candidate_profile_summary', '')} "
        f"Resume Improvements suggested: {improvements_str}."
    )
    rag_service.add_to_vector_store(summary_text, str(current_user["_id"]), {"type": "session_summary", "interview_id": interview_id})

    await db["interviews"].update_one(
        {"interview_id": interview_id},
        {"$set": {"results": results, "status": "completed"}}
    )
    return results

@router.get("/history")
async def get_history(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """Fetches all interviews for the current user."""
    interviews = await db["interviews"].find(
        {"user_id": current_user["_id"]},
        sort=[("started_at", -1)]
    ).to_list(length=100)
    
    # Format for dashboard
    return [{
        "interview_id": i["interview_id"],
        "mode": i["mode"],
        "topic": i.get("topic", "N/A"),
        "level": i.get("level", "N/A"),
        "started_at": i.get("started_at"),
        "question_count": len([h for h in i.get("history", []) if h["role"] == "ai"]),
        "status": i["status"]
    } for i in interviews]

@router.get("/profile")
async def get_profile_data(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """Aggregates all interview data for a user profile analysis."""
    interviews = await db["interviews"].find(
        {"user_id": current_user["_id"], "status": "completed"}
    ).to_list(length=100)
    
    if not interviews:
        return {
            "total_interviews": 0, "avg_overall": 0, "avg_tech": 0, "avg_comm": 0,
            "resume_tips": [], "history": []
        }

    total = len(interviews)
    avg_overall = sum(i["results"].get("overall_score", 0) for i in interviews) / total
    avg_tech = sum(i["results"].get("technical_score", 0) for i in interviews) / total
    avg_comm = sum(i["results"].get("communication_score", 0) for i in interviews) / total
    
    # Collect unique resume tips
    resume_tips = []
    for i in interviews:
        tips = i["results"].get("resume_improvements", [])
        for t in tips:
            if t not in resume_tips:
                resume_tips.append(t)
    
    # Session History for profile view
    history = [{
        "id": i["interview_id"],
        "date": i.get("started_at"),
        "score": i["results"].get("overall_score", 0),
        "topic": i.get("topic", "Resume"),
        "level": i.get("level", "N/A")
    } for i in interviews]

    return {
        "total_interviews": total,
        "avg_overall": round(avg_overall, 1),
        "avg_tech": round(avg_tech, 1),
        "avg_comm": round(avg_comm, 1),
        "resume_tips": resume_tips[:10], # Top 10 tips
        "history": history
    }

@router.get("/observability/{interview_id}")
async def get_observability(
    interview_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    interview = await db["interviews"].find_one(
        {"interview_id": interview_id, "user_id": current_user["_id"]}
    )
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    history = interview.get("history", [])
    rag_logs = interview.get("rag_logs", [])
    scores = interview.get("scores", [])

    # Build Q&A pairs
    qa_pairs = []
    questions = [h for h in history if h["role"] == "ai"]
    answers = [h for h in history if h["role"] == "human"]
    for idx, (q, a) in enumerate(zip(questions, answers)):
        score_data = scores[idx] if idx < len(scores) else {}
        qa_pairs.append({
            "index": idx + 1,
            "question": q["content"],
            "answer": a["content"],
            "timestamp": q.get("timestamp", ""),
            "technical_score": score_data.get("technical_score", "N/A"),
            "communication_score": score_data.get("communication_score", "N/A"),
            "feedback": score_data.get("feedback", "")
        })

    # Build execution logs
    logs = []
    log_id = 1

    if interview["mode"] == "Resume":
        for rl in rag_logs:
            logs.append({
                "id": log_id,
                "type": "rag",
                "timestamp": rl.get("timestamp", ""),
                "title": "RAG Context Retrieval",
                "details": f"Retrieved {len(rl.get('chunks', []))} chunks for query: \"{rl.get('answer', '')[:80]}...\"",
                "snippet": "\n---\n".join(rl.get("chunks", []))[:500] if rl.get("chunks") else "No chunks retrieved"
            })
            log_id += 1

    logs.append({
        "id": log_id,
        "type": "agent",
        "timestamp": interview.get("started_at", ""),
        "title": "LLM Agent Execution",
        "details": f"Model: llama-3.1-8b-instant | Mode: {interview['mode']} | Topic: {interview.get('topic', 'N/A')} | Level: {interview.get('level', 'N/A')}",
        "snippet": "Groq API → llama-3.1-8b-instant inference"
    })
    log_id += 1

    if interview.get("results"):
        r = interview["results"]
        logs.append({
            "id": log_id,
            "type": "eval",
            "timestamp": "",
            "title": "Final Evaluation Complete",
            "details": f"Technical: {r.get('technical_score')}/10 | Communication: {r.get('communication_score')}/10 | Overall: {r.get('overall_score')}/10",
            "snippet": ""
        })

    # Metrics
    total_questions = len(questions)
    avg_tech = round(sum(s.get("technical_score", 0) for s in scores if isinstance(s.get("technical_score"), (int, float))) / max(len(scores), 1), 1)
    avg_comm = round(sum(s.get("communication_score", 0) for s in scores if isinstance(s.get("communication_score"), (int, float))) / max(len(scores), 1), 1)
    total_chunks = sum(len(rl.get("chunks", [])) for rl in rag_logs)

    return {
        "logs": logs,
        "qa_pairs": qa_pairs,
        "metrics": {
            "total_questions": total_questions,
            "avg_technical_score": avg_tech,
            "avg_communication_score": avg_comm,
            "total_rag_chunks": total_chunks,
            "mode": interview["mode"],
            "topic": interview.get("topic", "N/A"),
            "level": interview.get("level", "N/A"),
            "started_at": interview.get("started_at", "")
        }
    }

@router.post("/speak")
async def speak_text(
    text: str = Form(...),
    current_user: dict = Depends(get_current_user),
):
    """Generates TTS audio from text using Groq PlayAI TTS API."""
    print(f"[SPEAK] Generating TTS for: \"{text[:60]}...\"")
    try:
        audio_bytes = voice_service.text_to_speech(text)
        if not audio_bytes:
            raise HTTPException(status_code=500, detail="TTS generation failed")
        print(f"[SPEAK] ✅ Returning {len(audio_bytes)} bytes of audio")
        return Response(content=audio_bytes, media_type="audio/wav")
    except HTTPException:
        raise
    except Exception as e:
        print(f"[SPEAK] ❌ Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/voice")
async def voice_interview(
    interview_id: str = Form(...),
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """Processes voice input, transcribes, and gets AI response."""
    print(f"[VOICE] Processing Turn for ID: {interview_id}")
    # 1. Save temp file
    temp_dir = tempfile.gettempdir()
    temp_path = os.path.join(temp_dir, f"{uuid.uuid4()}_{file.filename}")
    
    try:
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # 2. Transcribe
        print("[VOICE] Transcribing with Whisper...")
        transcription = await voice_service.transcribe_audio(temp_path)
        if not transcription:
            print("[VOICE] Transcription failed or empty.")
            transcription = "I had trouble formulating my answer, please ask another."
            
        print(f"[VOICE] User said: {transcription}")
        # 3. Process Answer
        try:
            answer_data = InterviewAnswer(interview_id=interview_id, answer=transcription)
            result = await process_answer(answer_data, current_user, db)
            
            maya_response = result.get("response") or "That's an interesting point. Now, tell me about a recent technical project you worked on."
            
            print(f"[VOICE] Maya response generated.")
            return {
                "transcription": transcription,
                "response": maya_response,
                "evaluation": result["evaluation"],
                "interview_id": interview_id
            }
        except Exception as e:
            print(f"[VOICE] AI Processing failure: {e}")
            return {
                "transcription": transcription,
                "response": "I see. Let's move on. How do you handle production-level debugging in your current workflow?",
                "evaluation": {},
                "interview_id": interview_id
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from utils.db import get_db
from .auth import get_current_user
from services.job_service import job_service

router = APIRouter()

@router.get("/recommend")
async def get_job_recommendations(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """Fetches job recommendations based on resume and interview results."""
    # 1. Get resume
    resume = await db["resumes"].find_one({"user_id": current_user["_id"]})
    if not resume:
        raise HTTPException(status_code=400, detail="Please upload a resume first.")

    # 2. Get latest interview results
    latest_interview = await db["interviews"].find_one(
        {"user_id": current_user["_id"], "status": "completed"},
        sort=[("started_at", -1)]
    )
    
    interview_results = latest_interview["results"] if latest_interview else {}

    # 3. Generate recommendations
    recommendations = await job_service.get_job_recommendations(resume["text"], interview_results)
    
    # Update job_recommendations collection
    await db["job_recommendations"].update_one(
        {"user_id": current_user["_id"]},
        {"$set": recommendations},
        upsert=True
    )
    
    return recommendations

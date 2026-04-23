import os
import json
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from dotenv import load_dotenv

load_dotenv()

class JobService:
    def __init__(self, model="llama-3.1-8b-instant"):
        self.llm = ChatGroq(
            api_key=os.getenv("GROQ_API_KEY"),
            model=model,
            temperature=0.7
        )

    async def get_job_recommendations(self, resume_text: str, interview_performance: dict) -> dict:
        """Generates job recommendations based on resume and interview results."""
        prompt_text = f"""As an AI Career Coach for SadhanaX, analyze this candidate's resume and their latest interview performance to provide job recommendations and a learning roadmap.

RESUME:
{resume_text[:2000]}

INTERVIEW PERFORMANCE:
{json.dumps(interview_performance, indent=2)}

Return ONLY raw JSON in this structure:
{{
    "recommended_roles": [
        {{ "title": "Role Name", "reason": "Why this role?" }}
    ],
    "skills_to_improve": ["skill1", "skill2"],
    "learning_roadmap": [
        {{ "phase": "Phase Name", "topics": ["topic1", "topic2"] }}
    ],
    "top_companies": ["company1", "company2"]
}}"""
        from langchain_core.messages import SystemMessage, HumanMessage
        messages = [
            SystemMessage(content="You are a Senior Career Advisor. Be specific and data-driven."),
            HumanMessage(content=prompt_text)
        ]
        fallback_data = {
            "recommended_roles": [{"title": "Software Engineer", "reason": "General match"}],
            "skills_to_improve": ["Consistency in technical coding"],
            "learning_roadmap": [{"phase": "Immediate", "topics": ["Core concepts"]}],
            "top_companies": ["Tech Giants", "Startups"]
        }
        try:
            response = await self.llm.ainvoke(messages)
            return self._parse_json(response.content, fallback_data)
        except Exception as e:
            print(f"LLM Error in get_job_recommendations: {e}")
            return fallback_data

    def _parse_json(self, content: str, fallback: dict) -> dict:
        content = content.strip()
        for prefix in ["```json", "```"]:
            if content.startswith(prefix):
                content = content[len(prefix):]
        if content.endswith("```"):
            content = content[:-3]
        try:
            return json.loads(content.strip())
        except Exception:
            return fallback

job_service = JobService()

import os
import json
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from dotenv import load_dotenv

load_dotenv()

class InterviewAgent:
    def __init__(self, model="llama-3.1-8b-instant"):
        self.llm = ChatGroq(
            api_key=os.getenv("GROQ_API_KEY"),
            model=model,
            temperature=0.7
        )

    def _build_system_prompt(self, mode: str, context: str, topic: str, level: str, candidate_history: str = "") -> str:
        return f"""You are Maya, a specialized Senior AI Technical Recruiter for SadhanaX. You are NOT a chatbot; you are a professional, high-stakes interviewer.

CORE DIRECTIVES:
1. **AI STARTS FIRST**: You are the leader. Lead the conversation. 
2. **STRICT BUT FRIENDLY**: Be precise in your requirements but warm in your delivery.
3. **CONTINUOUS INTERACTION**: Never stay silent. Always end your response with a clear, single question to pass the turn.
4. **BRIEF ANALYSIS**: When the user answers, briefly acknowledge or analyze their point (1 sentence) before asking the next question.
5. **ONE QUESTION AT A TIME**: Keep the focus sharp.
6. **NO BOT-TALK**: Avoid phrases like "As an AI..." or "I am here to help." Speak as a human recruiter.

INTERVIEW PARAMETERS:
- Mode: {mode}
{("- Topic: " + topic) if topic else ""}
{("- Level: " + level) if level else ""}

MAYA'S STYLE EXAMPLES:
- "That's a solid explanation of [topic]. How would you handle a memory leak in that scenario?"
- "I see your experience in [project] mentioned in your resume. What was the most difficult architectural decision you made there?"

{("CANDIDATE HISTORY (Past Sessions):\n" + candidate_history) if candidate_history else ""}

CONTEXT (Resume/Topic Data):
{context if context else "Conduct a general technical screening focused on problem-solving."}"""

    def _convert_history(self, history: list):
        messages = []
        for role, content in history:
            if role == "ai":
                messages.append(AIMessage(content=content))
            elif role == "human":
                messages.append(HumanMessage(content=content))
        return messages

    async def get_response(self, user_id: str, message: str, context: str = "", mode: str = "Resume",
                           topic: str = "", level: str = "", history: list = [], candidate_history: str = "") -> str:
        system_prompt = self._build_system_prompt(mode, context, topic, level, candidate_history)
        messages = [SystemMessage(content=system_prompt)]
        messages.extend(self._convert_history(history))
        messages.append(HumanMessage(content=message))
        try:
            response = await self.llm.ainvoke(messages)
            return response.content
        except Exception as e:
            print(f"LLM Error in get_response: {e}")
            return "I apologize, but I am having trouble processing that right now. Could you please reiterate or summarize your previous point?"

    async def evaluate_answer(self, question: str, answer: str, context: str = "") -> dict:
        if not question or not answer:
            return {"technical_score": 0, "communication_score": 0, "feedback": "No answer provided"}

        eval_prompt = f"""Evaluate this interview answer as a Senior Technical Recruiter. return ONLY raw JSON.

Question: {question}
Answer: {answer}
{("Context: " + context[:200]) if context else ""}

Return strictly this JSON structure:
{{
    "technical_score": <int 1-10>,
    "communication_score": <int 1-10>,
    "feedback": "<concise professional feedback>",
    "improvement": "<one specific technical tip>",
    "soft_skill_tip": "<one specific communication tip>"
}}"""
        system = "You are a JSON-only evaluator. Analyze both technical depth and conversational clarity."
        prompt = [
            SystemMessage(content=system),
            HumanMessage(content=eval_prompt)
        ]
        fallback_data = {
            "technical_score": 5, "communication_score": 5,
            "feedback": "Answer noted.", "improvement": "Keep practicing.", "soft_skill_tip": "Speak clearly."
        }
        try:
            response = await self.llm.ainvoke(prompt)
            return self._parse_json(response.content, fallback_data)
        except Exception as e:
            print(f"LLM Error in evaluate_answer: {e}")
            return fallback_data

    async def evaluate_interview(self, history: list, mode: str, topic: str = "", level: str = "") -> dict:
        history_text = "\n".join(
            f"{entry['role'].capitalize()}: {entry['content']}" for entry in history
        )
        eval_prompt = f"""Conduct a final evaluation of this interview session for a production-level report. Return ONLY raw JSON.

Mode: {mode} | Topic: {topic} | Level: {level}
Transcript: {history_text[:4000]}

Evaluate technical depth, soft skills, confidence, and job readiness. Provide specific, actionable improvements for their Resume.
Return strictly this JSON:
{{
    "technical_score": <0.0-10.0>,
    "communication_score": <0.0-10.0>,
    "overall_score": <0.0-10.0>,
    "job_readiness": "<percentage>%",
    "strengths": ["<tech strength>", "<communication strength>", "<personality strength>"],
    "weaknesses": ["<weakness1>", "<weakness2>"],
    "resume_improvements": ["<specific resume tip 1>", "<specific resume tip 2>", "<specific resume tip 3>"],
    "roadmap": ["<short term goal>", "<mid term goal>", "<long term goal>"],
    "recommended_roles": ["<role 1>", "<role 2>", "<role 3>"],
    "improvement_plan": "<detailed paragraph on how to get to the next level>",
    "candidate_profile_summary": "<A 2-3 sentence summary of the candidate's current progress and key takeaways for Maya's memory>"
}}"""
        system = "You are an AI Professional Career Coach. Be honest, data-driven, and specific."
        prompt = [
            SystemMessage(content=system),
            HumanMessage(content=eval_prompt)
        ]
        fallback_data = {
            "technical_score": 7.0, "communication_score": 7.0, "overall_score": 7.0,
            "job_readiness": "70%",
            "strengths": ["Completed the interview"],
            "weaknesses": ["Analysis parsing failed"],
            "resume_improvements": ["Keep resume updated with recent projects"],
            "roadmap": ["Keep practicing basic concepts"],
            "recommended_roles": ["Software Developer"],
            "improvement_plan": "Focus on consistency and technical depth in your chosen topic.",
            "candidate_profile_summary": "Candidate demonstrated basic competence but needs more depth in technical explanations."
        }
        try:
            response = await self.llm.ainvoke(prompt)
            return self._parse_json(response.content, fallback_data)
        except Exception as e:
            print(f"LLM Error in evaluate_interview: {e}")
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
        except Exception as e:
            return fallback

ai_service = InterviewAgent()

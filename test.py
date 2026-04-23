import PyPDF2
from docx import Document
import speech_recognition as sr
import pyttsx3
import os
from dotenv import load_dotenv
from langchain_groq import ChatGroq

# ------------------ LOAD API ------------------
load_dotenv()

llm = ChatGroq(
    api_key=os.getenv("api_key"),  # FIX THIS NAME
    model="llama-3.1-8b-instant"
)

# ------------------ TEXT EXTRACTION ------------------

def extract_pdf(path):
    text = ""
    with open(path, "rb") as file:
        reader = PyPDF2.PdfReader(file)
        for p in reader.pages:
            if p.extract_text():
                text += p.extract_text() + "\n"
    return text


def extract_word(path):
    doc = Document(path)
    text = ""
    for para in doc.paragraphs:
        text += para.text + "\n"
    return text


# ------------------ GET RESUME ------------------

path = input("Enter resume file (pdf/docx): ")

if path.endswith(".pdf"):
    resume_text = extract_pdf(path)
elif path.endswith(".docx"):
    resume_text = extract_word(path)
else:
    print("Unsupported file")
    exit()

print("✅ Resume loaded successfully!")

# ------------------ VOICE SETUP ------------------

engine = pyttsx3.init()
recognizer = sr.Recognizer()

# ------------------ INTERVIEW LOOP ------------------

while True:
    with sr.Microphone() as source:
        print("\n🎤 Speak...")
        audio = recognizer.listen(source)

    try:
        user_input = recognizer.recognize_google(audio)
        print("You:", user_input)

        if user_input.lower() == "exit":
            break

        # 🔥 RAG PROMPT (IMPORTANT)
        prompt = f"""
        You are an interviewer.

        This is the candidate resume:
        {resume_text}

        Based on this resume:
        - Ask interview questions
        - Analyze answers
        - Give suggestions

        User said: {user_input}
        """

        response = llm.invoke(prompt)
        answer = response.content

        print("AI:", answer)

        engine.say(answer)
        engine.runAndWait()

    except Exception as e:
        print("Error:", e)
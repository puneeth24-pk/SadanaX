import speech_recognition as sr
import pyttsx3
import os
from dotenv import load_dotenv
from langchain_groq import ChatGroq

# Load .env
load_dotenv()

# Groq setup
llm = ChatGroq(
    api_key=os.getenv("api_key"),
    model="llama-3.1-8b-instant"
)

# Voice setup
engine = pyttsx3.init()
recognizer = sr.Recognizer()

while True:
    with sr.Microphone() as source:
        print("\n🎤 Speak...")
        audio = recognizer.listen(source)

    try:
        text = recognizer.recognize_google(audio)
        print("You:", text)

        if text.lower() == "exit":
            break

        response = llm.invoke(text)
        answer = response.content

        print("AI:", answer)

        engine.say(answer)
        engine.runAndWait()

    except Exception as e:
        print("Error:", e)
import os
import tempfile
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

class VoiceService:
    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))

    async def transcribe_audio(self, audio_file_path: str) -> str:
        """Transcribes audio file using Groq Whisper API."""
        try:
            with open(audio_file_path, "rb") as file:
                transcription = self.client.audio.transcriptions.create(
                    file=(os.path.basename(audio_file_path), file.read()),
                    model="whisper-large-v3",
                    response_format="text",
                )
            return transcription
        except Exception as e:
            print(f"[STT] Error in transcription: {e}")
            return ""

    def text_to_speech(self, text: str) -> bytes:
        """Converts text to speech using Groq PlayAI TTS API. Returns WAV audio bytes."""
        try:
            print(f"[TTS] Generating speech for: \"{text[:60]}...\"")
            response = self.client.audio.speech.create(
                model="playai-tts",
                voice="Arista-PlayAI",
                input=text,
                response_format="wav",
            )
            # Get audio bytes from the response
            if hasattr(response, 'read'):
                audio_bytes = response.read()
            elif hasattr(response, 'content'):
                audio_bytes = response.content
            else:
                # Fallback: stream to temp file
                tmp = tempfile.NamedTemporaryFile(delete=False, suffix='.wav')
                response.stream_to_file(tmp.name)
                with open(tmp.name, 'rb') as f:
                    audio_bytes = f.read()
                os.remove(tmp.name)
            
            print(f"[TTS] ✅ Generated {len(audio_bytes)} bytes of audio")
            return audio_bytes
        except Exception as e:
            print(f"[TTS] ❌ Error generating speech: {e}")
            return b""

voice_service = VoiceService()

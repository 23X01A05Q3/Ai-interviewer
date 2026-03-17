import speech_recognition as sr
import tempfile
import os


class SpeechService:
    def __init__(self):
        self.recognizer = sr.Recognizer()

    def transcribe_audio(self, audio_file_path):
        """Transcribe audio file to text"""
        try:
            with sr.AudioFile(audio_file_path) as source:
                audio_data = self.recognizer.record(source)
                text = self.recognizer.recognize_google(audio_data)
                return {"text": text, "status": "success"}
        except sr.UnknownValueError:
            return {"text": "", "status": "error", "message": "Could not understand audio"}
        except sr.RequestError as e:
            return {"text": "", "status": "error", "message": f"Service error: {str(e)}"}

    def save_temp_audio(self, audio_data):
        """Save audio data to temporary file"""
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix='.wav')
        temp_file.write(audio_data)
        temp_file.close()
        return temp_file.name

    def cleanup_temp_file(self, file_path):
        """Remove temporary file"""
        try:
            os.unlink(file_path)
        except Exception:
            pass
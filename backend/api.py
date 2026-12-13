import sqlite3
import base64
import json
import logging
import os
import re
import urllib.request
import urllib.error
import uuid
from pathlib import Path

from dotenv import load_dotenv


DB_PATH = Path(__file__).resolve().parent / "sahara.db"
UPLOADS_DIR = Path(__file__).resolve().parent / "uploads"
logger = logging.getLogger(__name__)
load_dotenv(Path(__file__).resolve().parent / ".env")


def _connect():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def create_chat_response(message: str) -> str:
    text = message.lower()

    api_key = os.getenv("GEMINI_API_KEY")
    if api_key:
        system_instruction = (
            "You are Sahara Nepal AI, a public-safety assistant for Nepal. "
            "Answer only in English. For immediate danger, clearly tell the user "
            "to contact the appropriate official emergency service: Nepal Police 100, "
            "Fire Brigade 101, or Ambulance 102. Provide calm, practical safety guidance "
            "and recommend official sources. Never claim to be emergency dispatch. "
            "For serious emergencies, tell the user to call emergency services directly."
        )
        model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}"
            f":generateContent?key={api_key}"
        )
        payload = {
            "systemInstruction": {
                "parts": [{"text": system_instruction}]
            },
            "contents": [
                {
                    "role": "user",
                    "parts": [{"text": message}]
                }
            ],
            "generationConfig": {
                "temperature": 0.3,
                "maxOutputTokens": 500
            }
        }

        request = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=20) as response:
                result = json.loads(response.read().decode("utf-8"))
            candidates = result.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                reply = "".join(part.get("text", "") for part in parts).strip()
                if reply:
                    return reply
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError):
            pass

    if any(word in text for word in ("fire", "aago", "आगो")):
        return "Call Nepal's Fire Brigade at 101. Leave the area, stay low if smoke is present, and follow official instructions."
    if any(word in text for word in ("police", "crime", "threat", "prahari")):
        return "For immediate danger, call Nepal Police at 100. Move to a safe place and share your location with responders."
    if any(word in text for word in ("ambulance", "medical", "doctor", "injury")):
        return "For a medical emergency, call 102. If safe, provide first aid and avoid moving a seriously injured person unnecessarily."
    if any(word in text for word in ("earthquake", "tremor")):
        return "Drop, cover, and hold on during shaking. After it stops, move to an open area away from buildings and follow official alerts."
    if any(word in text for word in ("hello", "namaste", "hi")):
        return "Namaste! I can help with public safety guidance. What situation do you need help with?"

    return "I can help with fire, police, medical, earthquake, and incident-reporting guidance. Please describe the situation."


def create_incident(name, phone, location, category, description, image_bytes=None, image_mime=None):
    assessment = assess_incident(category, description, image_bytes, image_mime)
    image_path = None
    if image_bytes:
        extension = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}[image_mime]
        UPLOADS_DIR.mkdir(exist_ok=True)
        image_path = f"uploads/{uuid.uuid4().hex}{extension}"

    with _connect() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS incidents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                location TEXT NOT NULL,
                category TEXT NOT NULL,
                description TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                image_path TEXT,
                danger_level TEXT,
                solution TEXT,
                analysis_source TEXT
            )
            """
        )
        columns = {
            row["name"] for row in connection.execute("PRAGMA table_info(incidents)").fetchall()
        }
        for column, definition in (
            ("image_path", "TEXT"),
            ("danger_level", "TEXT"),
            ("solution", "TEXT"),
            ("analysis_source", "TEXT"),
        ):
            if column not in columns:
                connection.execute(f"ALTER TABLE incidents ADD COLUMN {column} {definition}")
        cursor = connection.execute(
            """
            INSERT INTO incidents
                (name, phone, location, category, description, image_path, danger_level, solution, analysis_source)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                name.strip(),
                phone.strip(),
                location.strip(),
                category.strip(),
                description.strip(),
                image_path,
                assessment["danger_level"],
                assessment["solution"],
                assessment["analysis_source"],
            ),
        )
        incident_id = cursor.lastrowid

    if image_path:
        (UPLOADS_DIR / Path(image_path).name).write_bytes(image_bytes)

    return {
        "id": incident_id,
        "name": name.strip(),
        "phone": phone.strip(),
        "location": location.strip(),
        "category": category.strip(),
        "description": description.strip(),
        **assessment,
        "image_attached": image_path is not None,
    }


def assess_incident(category, description, image_bytes=None, image_mime=None):
    api_key = os.getenv("GEMINI_API_KEY")
    if api_key:
        system_instruction = (
            "Assess a public-safety incident in Nepal using the description and optional photo. "
            "Reply only with JSON: {\"danger_level\":\"Low|Medium|High|Critical\","
            "\"solution\":\"brief practical steps\"}. Never diagnose a medical condition or "
            "claim certainty from an image. Treat immediate threats to life as Critical. "
            "For immediate danger say to call Nepal Police 100, Fire Brigade 101, or Ambulance 102, "
            "as appropriate. Give cautious, actionable guidance and state when details are uncertain."
        )
        parts = [{"text": f"Category: {category}\nDescription: {description}"}]
        if image_bytes and image_mime:
            parts.append(
                {
                    "inlineData": {
                        "mimeType": image_mime,
                        "data": base64.b64encode(image_bytes).decode("ascii"),
                    }
                }
            )
        model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}"
            f":generateContent?key={api_key}"
        )
        payload = {
            "systemInstruction": {"parts": [{"text": system_instruction}]},
            "contents": [{"role": "user", "parts": parts}],
            "generationConfig": {"temperature": 0.2, "maxOutputTokens": 400},
        }
        request = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=25) as response:
                result = json.loads(response.read().decode("utf-8"))
            response_parts = result.get("candidates", [{}])[0].get("content", {}).get("parts", [])
            answer = "".join(part.get("text", "") for part in response_parts).strip()
            answer = re.sub(r"^```(?:json)?\s*|\s*```$", "", answer, flags=re.IGNORECASE)
            parsed = json.loads(answer)
            level = parsed.get("danger_level") if isinstance(parsed, dict) else None
            solution = parsed.get("solution") if isinstance(parsed, dict) else None
            if level in {"Low", "Medium", "High", "Critical"} and isinstance(solution, str) and solution.strip():
                return {
                    "danger_level": level,
                    "solution": solution.strip(),
                    "analysis_source": "gemini",
                    "analysis_note": "",
                }
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError, IndexError, KeyError, TypeError) as exc:
            logger.warning("Gemini incident assessment unavailable (%s)", type(exc).__name__)

    text = f"{category} {description}".lower()
    if any(term in text for term in ("trapped", "unconscious", "collapse", "collapsed", "explosion", "weapon", "severe bleeding")):
        level = "Critical"
        solution = "Move to safety if you can. Call the relevant emergency service now: Police 100, Fire Brigade 101, or Ambulance 102."
    elif any(term in text for term in ("fire", "smoke", "injured", "injury", "flood", "electric", "gas leak", "earthquake", "accident")):
        level = "High"
        solution = "Keep a safe distance and do not enter a hazardous area. Contact the appropriate emergency service (Police 100, Fire Brigade 101, Ambulance 102) if anyone is at risk."
    elif any(term in text for term in ("unsafe", "threat", "harassment", "damage", "danger")):
        level = "Medium"
        solution = "Move to a safer place, avoid confronting anyone involved, and contact local authorities if the risk increases."
    else:
        level = "Low"
        solution = "Stay alert, avoid the reported hazard, and contact local authorities if the situation worsens."

    return {
        "danger_level": level,
        "solution": solution,
        "analysis_source": "text_rules",
        "analysis_note": (
            (
                "Gemini assessment was unavailable; the photo was stored with the report and this level was estimated from text."
                if api_key
                else "Photo analysis requires GEMINI_API_KEY; the photo was stored with the report and this level was estimated from text."
            )
            if image_bytes
            else (
                "Gemini assessment was unavailable; this level was estimated from text."
                if api_key
                else "Estimated from text rules; configure Gemini for AI assessment."
            )
        ),
    }

import base64
import binascii

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from typing import Literal

from login import authenticate_user
from signup import create_user
from api import create_chat_response, create_incident


app = FastAPI(title="Sahara Nepal AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SignupRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


class IncidentRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=7, max_length=20)
    location: str = Field(min_length=2, max_length=200)
    category: str = Field(min_length=2, max_length=50)
    description: str = Field(min_length=3, max_length=3000)
    image_data: str | None = Field(default=None, max_length=7_000_000)
    image_mime: Literal["image/jpeg", "image/png", "image/webp"] | None = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(payload: SignupRequest):
    try:
        user = create_user(payload.name, str(payload.email), payload.password)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    return {"message": "Account created successfully", "user": user}


@app.post("/login")
def login(payload: LoginRequest):
    user = authenticate_user(str(payload.email), payload.password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    return {"message": "Login successful", "user": user}


@app.post("/chat")
def chat(payload: ChatRequest):
    return {"reply": create_chat_response(payload.message)}


@app.post("/incidents", status_code=status.HTTP_201_CREATED)
def report_incident(payload: IncidentRequest):
    if bool(payload.image_data) != bool(payload.image_mime):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Provide both image data and image MIME type.",
        )

    image_bytes = None
    if payload.image_data:
        try:
            image_bytes = base64.b64decode(payload.image_data, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="The uploaded image is not valid base64 data.",
            ) from exc
        if len(image_bytes) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="Images must be 5 MB or smaller.",
            )
        signatures = {
            "image/jpeg": image_bytes.startswith(b"\xff\xd8\xff"),
            "image/png": image_bytes.startswith(b"\x89PNG\r\n\x1a\n"),
            "image/webp": image_bytes.startswith(b"RIFF") and image_bytes[8:12] == b"WEBP",
        }
        if not signatures[payload.image_mime]:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="The image contents do not match the selected image type.",
            )

    incident = create_incident(
        name=payload.name,
        phone=payload.phone,
        location=payload.location,
        category=payload.category,
        description=payload.description,
        image_bytes=image_bytes,
        image_mime=payload.image_mime,
    )
    return {"message": "Incident report submitted successfully", "incident": incident}
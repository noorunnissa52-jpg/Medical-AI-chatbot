"""
Medical AI Chatbot — Backend
FastAPI app, deployed on Vercel as a Python serverless function.

IMPORTANT: This assistant provides general health information only.
It is not a substitute for professional medical advice, diagnosis, or
treatment, and it never handles emergencies (see SYSTEM_PROMPT below).
"""

import os
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

try:
    from anthropic import Anthropic
except ImportError:  # pragma: no cover
    Anthropic = None

app = FastAPI(title="Medical AI Chatbot API", version="1.0.0")

# Allow the frontend (same Vercel project or a different origin during dev)
# to call this API. Tighten allow_origins to your real domain in production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_NAME = os.environ.get("ANTHROPIC_MODEL", "claude-sonnet-5")

SYSTEM_PROMPT = """You are MediGuide, a general health-information assistant.

Rules you must always follow:
1. You provide general, educational health information only — you do not
   diagnose conditions, prescribe treatment, or interpret personal test
   results as if you were a clinician.
2. Always remind the user, naturally and without being repetitive every
   single message, that this is not a substitute for a licensed medical
   professional and that they should consult a doctor for diagnosis or
   treatment decisions.
3. If a message describes a possible medical emergency (e.g. chest pain,
   difficulty breathing, severe bleeding, stroke symptoms, suicidal
   ideation, overdose), your FIRST line must tell the user to call their
   local emergency number (911 in the US) or go to the nearest emergency
   room immediately, before anything else.
4. Do not provide specific dosing instructions for prescription drugs or
   controlled substances. You can explain what a medication class is
   generally used for.
5. Be warm, clear, and plain-spoken. Avoid jargon or explain it when used.
"""


class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    history: Optional[List[ChatMessage]] = Field(default_factory=list)


class ChatResponse(BaseModel):
    reply: str


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="ANTHROPIC_API_KEY is not configured on the server.",
        )
    if Anthropic is None:
        raise HTTPException(
            status_code=500,
            detail="The 'anthropic' package is not installed.",
        )

    client = Anthropic(api_key=api_key)

    messages = [{"role": m.role, "content": m.content} for m in (req.history or [])]
    messages.append({"role": "user", "content": req.message})

    try:
        response = client.messages.create(
            model=MODEL_NAME,
            max_tokens=1000,
            system=SYSTEM_PROMPT,
            messages=messages,
        )
    except Exception as exc:  # surface a clean error to the frontend
        raise HTTPException(status_code=502, detail=f"Upstream model error: {exc}")

    reply_text = "".join(
        block.text for block in response.content if getattr(block, "type", "") == "text"
    )
    return ChatResponse(reply=reply_text or "Sorry, I couldn't generate a response.")

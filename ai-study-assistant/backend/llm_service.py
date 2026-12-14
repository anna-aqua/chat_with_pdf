import json
import os
from typing import Dict, List
from dotenv import load_dotenv
from google import genai
from google.genai import types
from pydantic import BaseModel

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise RuntimeError("GEMINI_API_KEY is missing in backend/.env")

client = genai.Client(api_key=api_key)
MODEL_ID = "gemini-3.5-flash-lite"


class Flashcard(BaseModel):
    question: str
    answer: str


class FlashcardSet(BaseModel):
    flashcards: List[Flashcard]


def answer_question(question: str, chunks: List[Dict[str, object]]) -> str:
    """Generates a grounded answer strictly from retrieved PDF chunks."""
    context_blocks = "\n\n".join(
        f"[Chunk #{c['chunk_id']}]\n{c['text']}" for c in chunks
    )

    prompt = f"""You are a helpful AI Study Assistant. Answer the student's question using ONLY the provided study material excerpts below.
- Cite page numbers (e.g., [Page 2]) whenever present in the text.
- Use clear bullet points or short paragraphs for readability.
- If the provided excerpts do not contain enough information to answer the question, clearly say: "I couldn't find the answer to that in the uploaded document."

STUDY MATERIAL EXCERPTS:
{context_blocks}

STUDENT QUESTION:
{question}
"""

    response = client.models.generate_content(
        model=MODEL_ID,
        contents=prompt,
    )
    return response.text or "No response generated."


def generate_summary(chunks: List[Dict[str, object]]) -> str:
    """Generates a structured revision summary from the uploaded document."""
    # Sample evenly across the document (up to 12 chunks) to stay fast and focused
    step = max(1, len(chunks) // 12)
    selected_chunks = chunks[::step][:12]
    context = "\n\n".join(str(c["text"]) for c in selected_chunks)

    prompt = f"""Create a concise, high-yield study summary from these lecture notes.
Format your response with:
1. **Core Topic Overview** (2-3 sentences)
2. **Key Concepts & Definitions** (bullet points with bold terms)
3. **Important Takeaways for Revision** (3-5 bullet points)

NOTES:
{context}
"""

    response = client.models.generate_content(
        model=MODEL_ID,
        contents=prompt,
    )
    return response.text or "Could not generate summary."


def generate_flashcards(chunks: List[Dict[str, object]], count: int = 6) -> List[Dict[str, str]]:
    """Generates structured Q&A flashcards using Gemini Structured Outputs."""
    step = max(1, len(chunks) // 10)
    selected_chunks = chunks[::step][:10]
    context = "\n\n".join(str(c["text"]) for c in selected_chunks)

    prompt = f"""Generate {count} high-quality study flashcards (question and concise answer) based strictly on the provided notes. Focus on key definitions, mechanisms, formulas, and exam-relevant concepts.

NOTES:
{context}
"""

    response = client.models.generate_content(
        model=MODEL_ID,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=FlashcardSet,
        ),
    )

    parsed = json.loads(response.text)
    return parsed.get("flashcards", [])
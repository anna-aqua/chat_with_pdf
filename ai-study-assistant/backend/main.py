import io
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pypdf import PdfReader
from chunking import chunk_text
from llm_service import answer_question, generate_flashcards, generate_summary
from vector_store import StudyVectorStore

app = FastAPI(title="AI Study Assistant API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

vector_store = StudyVectorStore()


class AskRequest(BaseModel):
    question: str
    top_k: int = 4


class StudyAidRequest(BaseModel):
    mode: str  # "summary" or "flashcards"
    count: int = 6


@app.get("/")
def health_check():
    return {
        "status": "ok",
        "loaded_document": vector_store.filename or None,
        "indexed_chunks": len(vector_store.chunks),
    }


@app.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    try:
        contents = await file.read()
        reader = PdfReader(io.BytesIO(contents))

        extracted_pages = []
        for page_num, page in enumerate(reader.pages, start=1):
            text = page.extract_text() or ""
            extracted_pages.append(f"[Page {page_num}] {text.strip()}")

        full_text = "\n\n".join(extracted_pages)

        if not full_text.strip():
            raise HTTPException(
                status_code=422,
                detail="No readable text found in this PDF (it may be a scanned image).",
            )

        chunks = chunk_text(full_text, chunk_size=800, overlap=150)
        vector_store.build_index(file.filename, chunks)

        return {
            "filename": file.filename,
            "total_pages": len(reader.pages),
            "character_count": len(full_text),
            "total_chunks": len(chunks),
            "indexed": True,
        }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to process PDF: {str(exc)}")


@app.post("/ask")
def ask_tutor(request: AskRequest):
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    if vector_store.index is None:
        raise HTTPException(status_code=400, detail="Please upload a PDF first.")

    try:
        matches = vector_store.search(request.question, top_k=request.top_k)
        answer = answer_question(request.question, matches)
        return {
            "question": request.question,
            "answer": answer,
            "sources": matches,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(exc)}")


@app.post("/study-aid")
def create_study_aid(request: StudyAidRequest):
    if vector_store.index is None or not vector_store.chunks:
        raise HTTPException(status_code=400, detail="Please upload a PDF first.")

    try:
        if request.mode == "summary":
            summary = generate_summary(vector_store.chunks)
            return {"mode": "summary", "summary": summary}
        elif request.mode == "flashcards":
            cards = generate_flashcards(vector_store.chunks, count=request.count)
            return {"mode": "flashcards", "flashcards": cards}
        else:
            raise HTTPException(status_code=400, detail="Invalid mode. Use 'summary' or 'flashcards'.")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Study aid generation failed: {str(exc)}")
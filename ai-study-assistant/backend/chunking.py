from typing import List, Dict


def chunk_text(
    text: str,
    chunk_size: int = 800,
    overlap: int = 150,
) -> List[Dict[str, object]]:
    """
    Splits extracted document text into overlapping word-aware chunks.
    """
    if overlap >= chunk_size:
        raise ValueError("overlap must be smaller than chunk_size")

    cleaned_text = " ".join(text.split())
    if not cleaned_text:
        return []

    chunks: List[Dict[str, object]] = []
    start = 0
    text_length = len(cleaned_text)
    chunk_id = 1

    while start < text_length:
        end = min(start + chunk_size, text_length)

        # Avoid cutting a word in half if we aren't at the end of the text
        if end < text_length:
            last_space = cleaned_text.rfind(" ", start, end)
            if last_space > start:
                end = last_space

        chunk_content = cleaned_text[start:end].strip()
        if chunk_content:
            chunks.append(
                {
                    "chunk_id": chunk_id,
                    "char_length": len(chunk_content),
                    "text": chunk_content,
                }
            )
            chunk_id += 1

        if end >= text_length:
            break

        # Move forward by (chunk_size - overlap) so consecutive chunks share context
        next_start = end - overlap
        if next_start <= start:
            next_start = end
        start = next_start

    return chunks
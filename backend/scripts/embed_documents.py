"""
One-time script: generate embeddings for all documents that have embedding=None.
Uses sentence-transformers/all-MiniLM-L6-v2 (384 dimensions, CPU-friendly).

Run from backend/:
    python scripts/embed_documents.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from loguru import logger

def main():
    sync_db_url = os.environ.get(
        "SYNC_DATABASE_URL",
        "postgresql://postgres:postgres@127.0.0.1:5433/llm_monitoring"
    )
    engine = create_engine(sync_db_url, echo=False)
    SessionLocal = sessionmaker(bind=engine)

    # Check how many need embedding
    with engine.connect() as conn:
        r = conn.execute(text("SELECT COUNT(*) FROM documents WHERE embedding IS NULL"))
        missing = r.scalar()
        logger.info(f"Documents needing embeddings: {missing}")
        if missing == 0:
            logger.success("All documents already have embeddings!")
            return

    # Load model
    logger.info("Loading sentence-transformers model (all-MiniLM-L6-v2)...")
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer("all-MiniLM-L6-v2")
    logger.success("Model loaded.")

    # Fetch docs without embeddings
    with engine.connect() as conn:
        rows = conn.execute(
            text("SELECT doc_id, content FROM documents WHERE embedding IS NULL ORDER BY chunk_index")
        ).fetchall()

    logger.info(f"Generating embeddings for {len(rows)} documents...")
    contents = [r[1] for r in rows]
    doc_ids = [str(r[0]) for r in rows]

    # Batch encode
    embeddings = model.encode(contents, batch_size=32, show_progress_bar=True, normalize_embeddings=True)

    # Update DB
    with engine.begin() as conn:
        for doc_id, emb in zip(doc_ids, embeddings):
            emb_list = emb.tolist()
            conn.execute(
                text("UPDATE documents SET embedding = CAST(:emb AS vector) WHERE doc_id = CAST(:doc_id AS uuid)"),
                {"emb": str(emb_list), "doc_id": doc_id}
            )
        logger.success(f"✅ Updated embeddings for {len(rows)} documents.")



if __name__ == "__main__":
    main()

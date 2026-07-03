"""
Document Knowledge Base Seeder
Seeds the documents table with ~40 chunks about LLM/RAG concepts for the live demo.

Run from: backend/
Usage: python scripts/seed_documents.py
"""

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import uuid
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from loguru import logger
from dotenv import load_dotenv
load_dotenv()

from app.database import Base
from app.models.document import Document

CHUNKS = [
    # RAG concepts
    ("Retrieval-Augmented Generation (RAG) is an AI framework that combines large language models with external knowledge retrieval. Instead of relying solely on knowledge encoded in model parameters, RAG retrieves relevant documents at inference time and includes them in the prompt context.", "concepts/rag_overview.md", 0),
    ("Vector embeddings are dense numerical representations of text that capture semantic meaning. Similar texts have similar embeddings, enabling cosine similarity search across a large corpus. Popular embedding models include OpenAI text-embedding-ada-002, Cohere embed-v3, and sentence-transformers/all-MiniLM-L6-v2.", "concepts/embeddings.md", 0),
    ("pgvector is a PostgreSQL extension that adds vector similarity search capabilities. It supports L2 distance, inner product, and cosine distance operators, and can create HNSW or IVFFlat indexes for approximate nearest neighbor search at scale.", "concepts/pgvector.md", 0),
    ("Chunking strategy is critical for RAG quality. Fixed-size chunking splits documents into equal-length segments. Semantic chunking uses sentence boundaries. Hierarchical chunking creates parent-child relationships. Chunk size and overlap significantly impact retrieval quality.", "concepts/chunking.md", 0),
    ("Faithfulness measures whether the generated answer is grounded in the retrieved context. A faithfulness score of 1.0 means every claim in the response can be traced to a retrieved document. Hallucinations occur when models generate plausible-sounding but ungrounded content.", "concepts/faithfulness.md", 0),
    ("Relevance scoring assesses how well retrieved documents match the user query. BM25 is a classic sparse retrieval method. Dense retrieval uses embedding similarity. Hybrid search combines both approaches to improve recall and precision.", "concepts/relevance.md", 0),
    ("Re-ranking is a second-stage filtering step that takes the top-k retrieved documents and re-scores them using a cross-encoder model. Cross-encoders consider query-document pairs jointly, producing higher-quality rankings than bi-encoders at the cost of latency.", "concepts/reranking.md", 0),
    ("TimescaleDB is a PostgreSQL extension that adds time-series optimizations: automatic partitioning by time (hypertables), continuous aggregates, and compression. It enables efficient queries like 'average latency per hour over the last 30 days' without full table scans.", "concepts/timescaledb.md", 0),
    # LLMOps concepts
    ("LLMOps (LLM Operations) refers to the practices and tools for deploying, monitoring, and maintaining large language model applications in production. Key metrics include token cost, latency percentiles, error rates, and output quality scores.", "concepts/llmops.md", 0),
    ("Token cost optimization strategies include: using smaller/cheaper models for simple queries, caching frequent responses, compressing context with summarization, and setting appropriate max_tokens limits. Monitoring per-request cost enables cost attribution by user and endpoint.", "concepts/cost_optimization.md", 0),
    ("Latency in LLM applications has multiple components: embedding computation, vector search, reranking, network round-trips to the LLM API, and token generation. Time-to-first-token (TTFT) and tokens-per-second (TPS) are key generation metrics.", "concepts/latency.md", 0),
    ("Anomaly detection in AI pipelines typically uses statistical methods like z-scores or CUSUM for detecting sudden changes in latency, cost, or error rates. More advanced approaches use seasonal decomposition to account for daily/weekly traffic patterns.", "concepts/anomaly_detection.md", 0),
    ("UMAP (Uniform Manifold Approximation and Projection) is a dimensionality reduction algorithm well-suited for visualizing high-dimensional embedding spaces. It preserves local and global structure better than t-SNE for large datasets, and runs faster.", "concepts/umap.md", 0),
    ("Prompt engineering involves designing and optimizing input prompts to elicit better responses from language models. Techniques include few-shot examples, chain-of-thought instructions, system prompts, and structured output formats.", "concepts/prompt_engineering.md", 0),
    ("Hallucination detection approaches include: faithfulness scoring (does the answer follow from the context?), fact verification against a knowledge base, self-consistency checking (asking the model the same question multiple ways), and uncertainty quantification.", "concepts/hallucination.md", 0),
    # Model cards
    ("Gemini 2.0 Flash is Google's lightweight, fast language model optimized for speed and efficiency. It offers a generous free tier via Google AI Studio, making it ideal for high-volume applications. Input: $0.075/1M tokens, Output: $0.30/1M tokens (as of 2024).", "models/gemini_flash.md", 0),
    ("GPT-4o Mini is OpenAI's most cost-efficient model, offering strong performance at a fraction of GPT-4's cost. Excellent for tasks where response quality is more important than raw reasoning power. Input: $0.15/1M tokens, Output: $0.60/1M tokens.", "models/gpt4o_mini.md", 0),
    ("Mistral 7B is an open-source language model from Mistral AI that outperforms Llama 2 13B on most benchmarks despite being smaller. Available on OpenRouter's free tier, making it useful for high-volume, cost-sensitive applications.", "models/mistral_7b.md", 0),
    ("Claude 3 Haiku is Anthropic's fastest and most compact model. Excellent at structured data extraction, code generation, and following complex instructions. Competitively priced at $0.25/1M input tokens.", "models/claude_haiku.md", 0),
    # FastAPI + architecture
    ("FastAPI is a modern Python web framework for building APIs with automatic OpenAPI documentation, native async/await support, and Pydantic-based data validation. Its WebSocket support makes it ideal for real-time monitoring dashboards.", "architecture/fastapi.md", 0),
    ("SQLAlchemy 2.0 introduces a fully async ORM with async_session and greenlet-based I/O. The async engine integrates with asyncpg for PostgreSQL, enabling non-blocking database queries that don't block the FastAPI event loop.", "architecture/sqlalchemy.md", 0),
    ("APScheduler (Advanced Python Scheduler) supports cron-style scheduling, interval-based jobs, and one-off delayed execution within a Python process. The AsyncIOScheduler variant integrates natively with FastAPI's async event loop.", "architecture/apscheduler.md", 0),
    ("sentence-transformers is a Python library built on top of Hugging Face Transformers for computing dense text embeddings. The 'all-MiniLM-L6-v2' model produces 384-dimensional embeddings and runs efficiently on CPU, making it suitable for local development without GPU.", "models/sentence_transformers.md", 0),
    # Dashboard features
    ("Recharts is a React charting library built on D3.js SVG primitives. It provides responsive containers, composable chart components, and excellent TypeScript support. Ideal for standard chart types: line, bar, area, scatter, pie, and treemap.", "frontend/recharts.md", 0),
    ("The Framer Motion library provides React animation capabilities including entrance/exit animations, spring physics, gesture-based interactions, and AnimatePresence for unmounting animations. Essential for creating polished, premium-feeling UIs.", "frontend/framer_motion.md", 0),
    ("Plotly.js supports 3D scatter plots, surface plots, and interactive visualizations suitable for displaying high-dimensional embedding projections. The react-plotly.js wrapper integrates it into React applications with full interactivity.", "frontend/plotly.md", 0),
    # Project-specific
    ("The trace waterfall (flame graph) visualizes the sequential stages of an LLM pipeline request: embedding computation → vector retrieval → reranking → LLM generation → post-processing. Each stage is shown as a horizontal bar proportional to its duration.", "features/trace_waterfall.md", 0),
    ("The cost simulator allows users to model how switching between LLM providers would affect monthly costs. By adjusting the target model via a slider, the projected cost chart updates instantly based on current token usage patterns scaled to 30 days.", "features/cost_simulator.md", 0),
    ("The embedding space explorer displays all document chunks and recent query embeddings projected to 2D using UMAP. Clicking a point reveals the full document chunk text, its source, and similarity score to the current query. Color coding groups by document topic.", "features/embedding_explorer.md", 0),
    ("Anomaly annotations are automatically added to time-series charts when the z-score of a metric exceeds 2.5 standard deviations from its rolling mean. Red bands highlight the anomalous period, and hover tooltips explain what triggered the alert.", "features/anomaly_annotations.md", 0),
    ("The command palette (Cmd+K) provides instant fuzzy-search navigation across dashboard pages, recent traces, models, and alerts. This interaction pattern, popularized by Linear and Vercel, dramatically improves power-user productivity.", "features/command_palette.md", 0),
    ("WebSocket connections enable the live feed panel to receive new traces in real time as they're ingested. Each new trace slides in with a Framer Motion animation, color-coded by status (green=success, red=error, amber=timeout).", "features/live_feed.md", 0),
    # RAG quality deep dive
    ("The 'high similarity, low faithfulness' quadrant in the retrieval quality scatter plot reveals a critical RAG failure mode: retrieved chunks are topically similar to the query but don't contain the specific facts needed to answer correctly, causing the model to hallucinate.", "quality/scatter_analysis.md", 0),
    ("Embedding drift occurs when the distribution of query embeddings shifts significantly from the distribution of document embeddings in the knowledge base. Symptoms include decreasing similarity scores and increasing hallucination rates over time.", "quality/embedding_drift.md", 0),
    ("Context window utilization tracks what fraction of the model's context window is used by the retrieved documents vs. the actual response. High utilization (>80%) can degrade response quality as the model struggles to focus on the most relevant parts.", "quality/context_window.md", 0),
    ("Reranking significantly improves RAG faithfulness by re-ordering retrieved chunks so the most answer-relevant content appears first in the context window. Cross-encoder rerankers like ms-marco-MiniLM-L-6-v2 add ~50-100ms latency but improve faithfulness by 15-25%.", "quality/reranking_impact.md", 0),
    # Deployment
    ("Vercel provides zero-config deployment for Next.js applications with automatic CDN distribution, preview deployments per PR, and built-in analytics. The free hobby tier supports personal portfolio projects with unlimited deployments.", "deployment/vercel.md", 0),
    ("Railway.app simplifies backend deployment with native PostgreSQL add-ons (including pgvector and TimescaleDB support), automatic SSL, and GitHub integration. The free Starter plan provides $5/month of compute credit, sufficient for low-traffic demo applications.", "deployment/railway.md", 0),
    ("Docker Compose orchestrates multi-container applications locally. For this project, it runs PostgreSQL with TimescaleDB and pgvector extensions in a single container, initialized via an SQL script that creates the required extensions.", "deployment/docker.md", 0),
    ("Environment variable management: never commit API keys to version control. Use .env files locally (listed in .gitignore), and platform-specific secrets management (Vercel's environment variables dashboard, Railway's variables tab) for production deployments.", "deployment/env_management.md", 0),
]


def seed_documents():
    sync_db_url = os.environ.get(
        "SYNC_DATABASE_URL",
        "postgresql://postgres:postgres@localhost:5432/llm_monitoring"
    )
    engine = create_engine(sync_db_url, echo=False)
    Base.metadata.create_all(engine)
    SessionLocal = sessionmaker(bind=engine)

    with SessionLocal() as session:
        existing = session.query(Document).count()
        if existing > 0:
            logger.info(f"Documents table already has {existing} rows. Skipping seed.")
            return

        logger.info(f"Seeding {len(CHUNKS)} document chunks...")
        for content, source, chunk_index in CHUNKS:
            doc = Document(
                doc_id=uuid.uuid4(),
                content=content,
                embedding=None,  # Will be computed when rag_pipeline first runs
                source=source,
                chunk_index=chunk_index,
            )
            session.add(doc)

        session.commit()
        logger.success(f"✅ Seeded {len(CHUNKS)} document chunks.")


if __name__ == "__main__":
    seed_documents()

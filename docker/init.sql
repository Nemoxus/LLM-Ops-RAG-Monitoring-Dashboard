-- ============================================
-- LLM RAG Monitoring Dashboard — DB Init
-- ============================================
-- Runs automatically when the container first starts.

-- Enable TimescaleDB extension (hypertable support)
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Enable pgvector extension (vector similarity search)
CREATE EXTENSION IF NOT EXISTS vector;

-- Optional: create a dedicated schema for vector objects
CREATE SCHEMA IF NOT EXISTS vector_store;

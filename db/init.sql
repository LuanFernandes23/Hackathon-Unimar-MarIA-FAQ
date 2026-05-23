-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- Documents uploaded by the pharmacy admin
-- ============================================================
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename TEXT NOT NULL,
    file_size_bytes INT,
    total_chunks INT DEFAULT 0,
    status TEXT DEFAULT 'processing' CHECK (status IN ('processing', 'indexed', 'rejected')),
    rejection_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Chunks with vector embeddings (OpenAI text-embedding-3-small)
-- ============================================================
CREATE TABLE IF NOT EXISTS chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    embedding vector(1536),
    chunk_index INT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chunks_embedding_idx
    ON chunks USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);

-- ============================================================
-- Voice tone / personality configuration (singleton row, id=1)
-- ============================================================
CREATE TABLE IF NOT EXISTS voice_tone_config (
    id INT PRIMARY KEY DEFAULT 1,
    content TEXT NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT now()
);

INSERT INTO voice_tone_config (id, content)
VALUES (1, 'Você é a MarIA, assistente virtual da farmácia. Responda sempre de forma simpática, clara e objetiva. Nunca prescreva medicamentos ou altere dosagens. Para dúvidas complexas de saúde, oriente o cliente a procurar um profissional de saúde.')
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- Telegram sessions
-- ============================================================
CREATE TABLE IF NOT EXISTS telegram_sessions (
    chat_id BIGINT PRIMARY KEY,
    username TEXT,
    first_name TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    last_active TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Telegram interactions (stored for future AI training)
-- ============================================================
CREATE TABLE IF NOT EXISTS telegram_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chat_id BIGINT REFERENCES telegram_sessions(chat_id) ON DELETE CASCADE,
    user_message TEXT NOT NULL,
    bot_response TEXT NOT NULL,
    intent TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Fake orders table (simulates pharmacy system integration)
-- ============================================================
CREATE TABLE IF NOT EXISTS fake_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cpf TEXT NOT NULL,
    order_number TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK (status IN ('em_processamento', 'enviado', 'entregue', 'cancelado')),
    products JSONB NOT NULL DEFAULT '[]',
    total_value NUMERIC(10, 2) NOT NULL,
    estimated_delivery DATE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Seed: Fake orders (3 CPFs, 10 orders total)
-- ============================================================
INSERT INTO fake_orders (cpf, order_number, status, products, total_value, estimated_delivery) VALUES
-- CPF: 123.456.789-00
('12345678900', 'PED-2026-001', 'entregue',
 '[{"nome": "Dipirona 500mg (caixa 20cp)", "quantidade": 2, "valor_unitario": 8.90}, {"nome": "Paracetamol 750mg (caixa 20cp)", "quantidade": 1, "valor_unitario": 6.50}]',
 24.30, '2026-05-10'),

('12345678900', 'PED-2026-002', 'enviado',
 '[{"nome": "Omeprazol 20mg (caixa 28cp)", "quantidade": 1, "valor_unitario": 22.00}, {"nome": "Buscopan Composto (caixa 20cp)", "quantidade": 1, "valor_unitario": 31.50}]',
 53.50, '2026-05-25'),

('12345678900', 'PED-2026-003', 'em_processamento',
 '[{"nome": "Vitamina D 2000UI (frasco 60cp)", "quantidade": 1, "valor_unitario": 45.00}]',
 45.00, '2026-05-27'),

('12345678900', 'PED-2026-004', 'cancelado',
 '[{"nome": "Ibuprofeno 600mg (caixa 20cp)", "quantidade": 2, "valor_unitario": 18.00}]',
 36.00, NULL),

-- CPF: 987.654.321-00
('98765432100', 'PED-2026-005', 'entregue',
 '[{"nome": "Amoxicilina 500mg (caixa 21cp)", "quantidade": 1, "valor_unitario": 28.90}, {"nome": "Probiótico Lactobacillus (frasco 30cp)", "quantidade": 1, "valor_unitario": 55.00}]',
 83.90, '2026-05-08'),

('98765432100', 'PED-2026-006', 'enviado',
 '[{"nome": "Losartana 50mg (caixa 30cp)", "quantidade": 2, "valor_unitario": 12.00}, {"nome": "Atenolol 25mg (caixa 30cp)", "quantidade": 1, "valor_unitario": 9.50}]',
 33.50, '2026-05-24'),

('98765432100', 'PED-2026-007', 'em_processamento',
 '[{"nome": "Metformina 850mg (caixa 30cp)", "quantidade": 1, "valor_unitario": 15.00}, {"nome": "Glibenclamida 5mg (caixa 30cp)", "quantidade": 1, "valor_unitario": 11.00}]',
 26.00, '2026-05-28'),

-- CPF: 555.444.333-22
('55544433322', 'PED-2026-008', 'entregue',
 '[{"nome": "Cetirizina 10mg (caixa 20cp)", "quantidade": 1, "valor_unitario": 14.50}, {"nome": "Desloratadina 5mg (caixa 10cp)", "quantidade": 1, "valor_unitario": 22.00}]',
 36.50, '2026-05-12'),

('55544433322', 'PED-2026-009', 'enviado',
 '[{"nome": "Dorflex (caixa 36cp)", "quantidade": 2, "valor_unitario": 19.80}]',
 39.60, '2026-05-26'),

('55544433322', 'PED-2026-010', 'em_processamento',
 '[{"nome": "Complexo B (frasco 60cp)", "quantidade": 1, "valor_unitario": 32.00}, {"nome": "Vitamina C 1g (caixa 10 efervescentes)", "quantidade": 2, "valor_unitario": 18.00}]',
 68.00, '2026-05-29')

ON CONFLICT (order_number) DO NOTHING;

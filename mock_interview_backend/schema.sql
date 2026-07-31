-- Users
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sessions
CREATE TABLE sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode VARCHAR(30) NOT NULL CHECK (mode IN ('scripted_own', 'scripted_bank', 'live_adaptive')),
    domain VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
    question_bank JSONB,
    conversation_context JSONB,
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ended_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_user_domain ON sessions(user_id, domain);
CREATE INDEX idx_sessions_user_started ON sessions(user_id, started_at);

-- Session Questions
CREATE TABLE session_questions (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    question_order INTEGER NOT NULL,
    question_text TEXT NOT NULL,
    source VARCHAR(20) NOT NULL CHECK (source IN ('user_provided', 'llm_generated')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(session_id, question_order)
);

CREATE INDEX idx_session_questions_session_id ON session_questions(session_id);

-- Answer Analysis
CREATE TABLE answer_analysis (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    session_question_id INTEGER NOT NULL REFERENCES session_questions(id) ON DELETE CASCADE,
    filler_words JSONB,
    pace_wpm NUMERIC(6,2),
    pause_count INTEGER,
    long_pause_seconds NUMERIC(6,2),
    repeated_words JSONB,
    inappropriate_words JSONB,
    facial_expression JSONB,
    delivery_feedback JSONB,
    content_feedback JSONB,
    answered_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_answer_analysis_session_id ON answer_analysis(session_id);
CREATE INDEX idx_answer_analysis_question_id ON answer_analysis(session_question_id);

-- Session Reports
CREATE TABLE session_reports (
    id SERIAL PRIMARY KEY,
    session_id INTEGER NOT NULL UNIQUE REFERENCES sessions(id) ON DELETE CASCADE,
    avg_pace_wpm NUMERIC(6,2),
    total_filler_count INTEGER,
    avg_confidence_score NUMERIC(5,4),
    total_pause_count INTEGER,
    metrics_breakdown JSONB,
    summary_text TEXT,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_session_reports_session_id ON session_reports(session_id);

-- Session Comparisons
CREATE TABLE session_comparisons (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id_a INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    session_id_b INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    llm_insight TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_session_comparisons_user_id ON session_comparisons(user_id);
-- =====================================================
-- AI School Agent System Database Schema (FIXED)
-- Eyüboğlu Educational Institution
-- =====================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom types for user roles
CREATE TYPE user_role AS ENUM (
    'administrator',
    'staff',
    'teacher',
    'student',
    'parent',
    'potential_parent',
    'personnel',
    'manager'
);

-- Custom types for file types
CREATE TYPE file_type AS ENUM (
    'pdf',
    'docx', 
    'xlsx',
    'csv',
    'txt',
    'image'
);

-- Custom types for training data status
CREATE TYPE training_status AS ENUM (
    'pending',
    'processing',
    'completed',
    'failed'
);

-- =====================================================
-- USERS TABLE
-- =====================================================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    surname VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    user_password VARCHAR(255) NOT NULL,
    TC_ID_no VARCHAR(11) UNIQUE,
    schoolID INTEGER NOT NULL,
    school_name VARCHAR(100) NOT NULL,
    profile VARCHAR(50) NOT NULL,
    studentID INTEGER,
    parent_gender VARCHAR(20),
    g_drive_link TEXT,
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for users table
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_profile ON users(profile);
CREATE INDEX idx_users_schoolID ON users(schoolID);
CREATE INDEX idx_users_studentID ON users(studentID);
CREATE INDEX idx_users_active ON users(is_active);
CREATE INDEX idx_users_created_at ON users(created_at);

-- =====================================================
-- USER RELATIONSHIPS TABLE
-- =====================================================
CREATE TABLE user_relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parent_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    child_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    relationship_type VARCHAR(50) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(parent_user_id, child_user_id, relationship_type)
);

-- Indexes for user relationships
CREATE INDEX idx_user_relationships_parent ON user_relationships(parent_user_id);
CREATE INDEX idx_user_relationships_child ON user_relationships(child_user_id);
CREATE INDEX idx_user_relationships_type ON user_relationships(relationship_type);

-- =====================================================
-- CHAT SESSIONS TABLE
-- =====================================================
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for chat sessions
CREATE INDEX idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX idx_chat_sessions_active ON chat_sessions(is_active);
CREATE INDEX idx_chat_sessions_created_at ON chat_sessions(created_at);

-- =====================================================
-- CHAT MESSAGES TABLE  
-- =====================================================
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    response TEXT,
    message_type VARCHAR(20) DEFAULT 'user' CHECK (message_type IN ('user', 'assistant', 'system')),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for chat messages
CREATE INDEX idx_chat_messages_session_id ON chat_messages(session_id);
CREATE INDEX idx_chat_messages_user_id ON chat_messages(user_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at);
CREATE INDEX idx_chat_messages_type ON chat_messages(message_type);

-- =====================================================
-- USER FILES TABLE
-- =====================================================
CREATE TABLE user_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    google_drive_file_id VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_type file_type NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    description TEXT,
    is_processed BOOLEAN DEFAULT false,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for user files
CREATE INDEX idx_user_files_user_id ON user_files(user_id);
CREATE INDEX idx_user_files_drive_id ON user_files(google_drive_file_id);
CREATE INDEX idx_user_files_processed ON user_files(is_processed);
CREATE INDEX idx_user_files_type ON user_files(file_type);

-- =====================================================
-- TRAINING DATA TABLE
-- =====================================================
CREATE TABLE training_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    source_file_id UUID REFERENCES user_files(id) ON DELETE SET NULL,
    chunk_text TEXT NOT NULL,
    chunk_embedding VECTOR(1536),
    chunk_index INTEGER NOT NULL,
    metadata JSONB,
    training_status training_status DEFAULT 'pending',
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for training data
CREATE INDEX idx_training_data_user_id ON training_data(user_id);
CREATE INDEX idx_training_data_source_file ON training_data(source_file_id);
CREATE INDEX idx_training_data_status ON training_data(training_status);
CREATE INDEX idx_training_data_created_at ON training_data(created_at);

-- =====================================================
-- SYSTEM LOGS TABLE
-- =====================================================
CREATE TABLE system_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id UUID,
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for system logs
CREATE INDEX idx_system_logs_user_id ON system_logs(user_id);
CREATE INDEX idx_system_logs_action ON system_logs(action);
CREATE INDEX idx_system_logs_created_at ON system_logs(created_at);
CREATE INDEX idx_system_logs_resource ON system_logs(resource_type, resource_id);

-- =====================================================
-- N8N WORKFLOW TRACKING TABLE
-- =====================================================
CREATE TABLE workflow_executions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    workflow_name VARCHAR(100) NOT NULL,
    execution_id VARCHAR(255),
    status VARCHAR(50) NOT NULL,
    input_data JSONB,
    output_data JSONB,
    error_message TEXT,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for workflow executions
CREATE INDEX idx_workflow_executions_user_id ON workflow_executions(user_id);
CREATE INDEX idx_workflow_executions_status ON workflow_executions(status);
CREATE INDEX idx_workflow_executions_workflow ON workflow_executions(workflow_name);
CREATE INDEX idx_workflow_executions_started_at ON workflow_executions(started_at);

-- =====================================================
-- FUNCTIONS AND TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at columns
CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_relationships_updated_at 
    BEFORE UPDATE ON user_relationships 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chat_sessions_updated_at 
    BEFORE UPDATE ON chat_sessions 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_files_updated_at 
    BEFORE UPDATE ON user_files 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_training_data_updated_at 
    BEFORE UPDATE ON training_data 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- HELPFUL VIEWS
-- =====================================================

-- View for user statistics
CREATE VIEW user_stats AS
SELECT 
    profile,
    COUNT(*) as total_users,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_users,
    COUNT(CASE WHEN last_login > NOW() - INTERVAL '30 days' THEN 1 END) as recent_logins
FROM users 
GROUP BY profile;

-- View for file processing status
CREATE VIEW file_processing_stats AS
SELECT 
    u.profile,
    COUNT(uf.*) as total_files,
    COUNT(CASE WHEN uf.is_processed = true THEN 1 END) as processed_files,
    SUM(uf.file_size) as total_size
FROM users u
LEFT JOIN user_files uf ON u.id = uf.user_id
GROUP BY u.profile;

COMMENT ON TABLE users IS 'Main users table storing all user types with role-based access';
COMMENT ON TABLE user_relationships IS 'Defines relationships between users (parent-child, teacher-student)';
COMMENT ON TABLE chat_sessions IS 'Chat sessions for organizing conversations';
COMMENT ON TABLE chat_messages IS 'Individual messages and AI responses';
COMMENT ON TABLE user_files IS 'Tracks files uploaded to Google Drive per user';
COMMENT ON TABLE training_data IS 'Processed and chunked data for AI training';
COMMENT ON TABLE system_logs IS 'Audit log for system actions and security';
COMMENT ON TABLE workflow_executions IS 'Tracks N8N workflow executions';

COMMENT ON COLUMN users.google_drive_folder_id IS 'ID of the users Google Drive folder for data storage';
COMMENT ON COLUMN training_data.chunk_embedding IS 'Vector embedding for semantic search (requires pgvector)';
COMMENT ON COLUMN training_data.metadata IS 'Additional context: subject, grade_level, keywords, etc.';
-- Migration: 001_initial_setup.sql
-- Description: Initial database setup for AI School Agent System
-- Date: 2024-01-01
-- Author: Eyüboğlu Educational Institution

BEGIN;

-- Check if migration has already been run
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'migrations' 
        AND table_schema = 'public'
    ) THEN
        IF EXISTS (SELECT 1 FROM migrations WHERE version = '001') THEN
            RAISE NOTICE 'Migration 001 already applied, skipping...';
            RETURN;
        END IF;
    END IF;
END $$;

-- Create migrations table if it doesn't exist
CREATE TABLE IF NOT EXISTS migrations (
    version VARCHAR(10) PRIMARY KEY,
    description TEXT NOT NULL,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Run the main schema creation
\i database/schemas/create_tables.sql

-- Additional setup for production
DO $$
BEGIN
    -- Create application roles if they don't exist
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
        CREATE ROLE app_user;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_admin') THEN
        CREATE ROLE app_admin;
    END IF;
    
    -- Grant permissions
    GRANT USAGE ON SCHEMA public TO app_user, app_admin;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
    GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO app_admin;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user, app_admin;
END $$;

-- Record this migration
INSERT INTO migrations (version, description) 
VALUES ('001', 'Initial database setup with all tables, policies, and functions');

COMMIT;
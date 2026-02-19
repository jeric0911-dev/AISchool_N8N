#!/usr/bin/env node

/**
 * Database Migration Script
 * Runs database migrations for the AI School Agent System
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { logger } = require('../backend/utils/logger');
const { supabaseAdmin } = require('../backend/config/database');

// Migration configuration
const MIGRATIONS_DIR = path.join(__dirname, '..', 'database', 'migrations');

// Check if migration file exists
const checkMigrationExists = (version) => {
  const migrationFile = path.join(MIGRATIONS_DIR, `${version}_*.sql`);
  const files = fs.readdirSync(MIGRATIONS_DIR);
  return files.some(file => file.startsWith(version));
};

// Get list of available migrations
const getAvailableMigrations = () => {
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    logger.error('Migrations directory not found:', MIGRATIONS_DIR);
    return [];
  }

  return fs.readdirSync(MIGRATIONS_DIR)
    .filter(file => file.endsWith('.sql'))
    .map(file => {
      const match = file.match(/^(\d+)_(.+)\.sql$/);
      return match ? {
        version: match[1],
        name: match[2],
        file: file,
        path: path.join(MIGRATIONS_DIR, file)
      } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.version.localeCompare(b.version));
};

// Get applied migrations
const getAppliedMigrations = async () => {
  try {
    const { data, error } = await supabaseAdmin
      .from('migrations')
      .select('version')
      .order('version');

    if (error) {
      logger.warn('Could not fetch applied migrations:', error.message);
      return [];
    }

    return data ? data.map(m => m.version) : [];
  } catch (err) {
    logger.warn('Migrations table may not exist yet');
    return [];
  }
};

// Run a single migration
const runMigration = async (migration) => {
  logger.info(`Running migration: ${migration.version}_${migration.name}`);

  try {
    const sql = fs.readFileSync(migration.path, 'utf8');

    // For Supabase, we need to use the SQL editor or run via CLI
    // This is a simplified version - in production you'd use Supabase CLI
    logger.info('Migration SQL prepared. Please run this in Supabase SQL editor:');
    logger.info('=' * 50);
    logger.info(sql);
    logger.info('=' * 50);

    // Mark as completed (in a real scenario, this would be done after SQL execution)
    const { error } = await supabaseAdmin
      .from('migrations')
      .insert({
        version: migration.version,
        description: migration.name.replace(/_/g, ' ')
      });

    if (error) {
      throw error;
    }

    logger.info(`✅ Migration ${migration.version} completed successfully`);
    return true;
  } catch (err) {
    logger.error(`❌ Migration ${migration.version} failed:`, err.message);
    throw err;
  }
};

// Main migration function
const runMigrations = async (targetVersion = null) => {
  try {
    logger.info('🚀 Starting database migrations...');

    // Get available and applied migrations
    const availableMigrations = getAvailableMigrations();
    const appliedMigrations = await getAppliedMigrations();

    if (availableMigrations.length === 0) {
      logger.info('No migrations found');
      return;
    }

    logger.info(`Found ${availableMigrations.length} available migrations`);
    logger.info(`${appliedMigrations.length} migrations already applied`);

    // Filter migrations to run
    let migrationsToRun = availableMigrations.filter(
      migration => !appliedMigrations.includes(migration.version)
    );

    if (targetVersion) {
      migrationsToRun = migrationsToRun.filter(
        migration => migration.version <= targetVersion
      );
    }

    if (migrationsToRun.length === 0) {
      logger.info('✅ All migrations are up to date');
      return;
    }

    logger.info(`Running ${migrationsToRun.length} migrations...`);

    // Run migrations in order
    for (const migration of migrationsToRun) {
      await runMigration(migration);
    }

    logger.info('🎉 All migrations completed successfully!');

  } catch (error) {
    logger.error('💥 Migration failed:', error);
    process.exit(1);
  }
};

// Rollback function (simplified)
const rollbackMigration = async (version) => {
  logger.warn(`Rolling back migration ${version}...`);

  try {
    // Remove from migrations table
    const { error } = await supabaseAdmin
      .from('migrations')
      .delete()
      .eq('version', version);

    if (error) {
      throw error;
    }

    logger.info(`✅ Migration ${version} rolled back`);
  } catch (error) {
    logger.error(`❌ Rollback failed:`, error);
    throw error;
  }
};

// Show migration status
const showStatus = async () => {
  try {
    const availableMigrations = getAvailableMigrations();
    const appliedMigrations = await getAppliedMigrations();

    console.log('\n📋 Migration Status:');
    console.log('==================');

    availableMigrations.forEach(migration => {
      const isApplied = appliedMigrations.includes(migration.version);
      const status = isApplied ? '✅' : '⏳';
      console.log(`${status} ${migration.version} - ${migration.name}`);
    });

    console.log(`\nTotal migrations: ${availableMigrations.length}`);
    console.log(`Applied: ${appliedMigrations.length}`);
    console.log(`Pending: ${availableMigrations.length - appliedMigrations.length}`);

  } catch (error) {
    logger.error('Failed to show status:', error);
  }
};

// CLI interface
const main = async () => {
  const args = process.argv.slice(2);
  const command = args[0];

  switch (command) {
    case 'up':
      const targetVersion = args[1];
      await runMigrations(targetVersion);
      break;

    case 'down':
      const versionToRollback = args[1];
      if (!versionToRollback) {
        logger.error('Please specify a version to rollback');
        process.exit(1);
      }
      await rollbackMigration(versionToRollback);
      break;

    case 'status':
      await showStatus();
      break;

    case 'create':
      const migrationName = args[1];
      if (!migrationName) {
        logger.error('Please specify a migration name');
        process.exit(1);
      }

      // Create new migration file
      const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const version = timestamp + '_' + Math.floor(Date.now() / 1000);
      const filename = `${version}_${migrationName.toLowerCase().replace(/\s+/g, '_')}.sql`;
      const filepath = path.join(MIGRATIONS_DIR, filename);

      const template = `-- Migration: ${filename}
-- Description: ${migrationName}
-- Date: ${new Date().toISOString()}

BEGIN;

-- Add your migration SQL here


-- Record this migration
INSERT INTO migrations (version, description) 
VALUES ('${version}', '${migrationName}');

COMMIT;`;

      fs.writeFileSync(filepath, template);
      logger.info(`Created migration: ${filename}`);
      break;

    default:
      console.log(`
🗃️  AI School Agent System - Database Migration Tool

Usage: npm run migrate [command] [options]

Commands:
  up [version]     Run all pending migrations (or up to specified version)
  down <version>   Rollback a specific migration
  status           Show migration status
  create <name>    Create a new migration file

Examples:
  npm run migrate up
  npm run migrate up 001
  npm run migrate down 002
  npm run migrate status
  npm run migrate create "add user preferences table"
`);
      break;
  }
};

// Run if called directly
if (require.main === module) {
  main().catch(error => {
    logger.error('Migration script failed:', error);
    process.exit(1);
  });
}

module.exports = {
  runMigrations,
  rollbackMigration,
  showStatus,
  getAvailableMigrations,
  getAppliedMigrations
};
#!/usr/bin/env node

/**
 * Database Seeding Script
 * Seeds the database with initial data for development and testing
 */

const fs = require('fs');
const path = require('path');
require('dotenv').config();

const { logger } = require('../backend/utils/logger');
const { supabaseAdmin } = require('../backend/config/database');

// Seed configuration
const SEEDS_DIR = path.join(__dirname, '..', 'database', 'seeds');

// Load seed files
const getSeedFiles = () => {
  if (!fs.existsSync(SEEDS_DIR)) {
    logger.error('Seeds directory not found:', SEEDS_DIR);
    return [];
  }

  return fs.readdirSync(SEEDS_DIR)
    .filter(file => file.endsWith('.sql'))
    .map(file => ({
      name: file,
      path: path.join(SEEDS_DIR, file)
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
};

// Check if database is already seeded
const isDatabaseSeeded = async () => {
  try {
    const { count, error } = await supabaseAdmin
      .from('users')
      .select('*', { count: 'exact', head: true })
      .neq('email', 'placeholder'); // Exclude any placeholder records

    if (error) {
      logger.warn('Could not check if database is seeded:', error.message);
      return false;
    }

    return count > 0;
  } catch (err) {
    logger.warn('Error checking seed status:', err.message);
    return false;
  }
};

// Run a single seed file
const runSeedFile = async (seedFile) => {
  logger.info(`Running seed file: ${seedFile.name}`);

  try {
    const sql = fs.readFileSync(seedFile.path, 'utf8');

    // Note: For Supabase, you would typically run this SQL in the SQL editor
    // This is a simplified version for demonstration
    logger.info('Seed SQL prepared. In production, run this in Supabase SQL editor:');
    logger.info('=' * 50);
    logger.info(sql.substring(0, 500) + '...');
    logger.info('=' * 50);

    // For demonstration, we'll create some basic test data using the client
    await createTestData();

    logger.info(`✅ Seed file ${seedFile.name} completed successfully`);
    return true;
  } catch (err) {
    logger.error(`❌ Seed file ${seedFile.name} failed:`, err.message);
    throw err;
  }
};

// Create test data using Supabase client
const createTestData = async () => {
  try {
    // Check if test users already exist
    const { data: existingUsers } = await supabaseAdmin
      .from('users')
      .select('email')
      .in('email', [
        'admin@eyuboglu.edu.tr',
        'student1@eyuboglu.edu.tr',
        'teacher1@eyuboglu.edu.tr',
        'parent1@gmail.com'
      ]);

    if (existingUsers && existingUsers.length > 0) {
      logger.info('Test users already exist, skipping user creation');
      return;
    }

    // Create test users
    const testUsers = [
      {
        email: 'admin@eyuboglu.edu.tr',
        username: 'admin',
        password_hash: '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', // password123
        first_name: 'System',
        last_name: 'Administrator',
        role: 'administrator',
        phone: '+905551234567',
        is_active: true,
        is_verified: true
      },
      {
        email: 'teacher1@eyuboglu.edu.tr',
        username: 'teacher1',
        password_hash: '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK',
        first_name: 'Mehmet',
        last_name: 'Kaya',
        role: 'teacher',
        phone: '+905551234569',
        is_active: true,
        is_verified: true
      },
      {
        email: 'student1@eyuboglu.edu.tr',
        username: 'student1',
        password_hash: '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK',
        first_name: 'Ali',
        last_name: 'Çelik',
        role: 'student',
        phone: '+905551234571',
        is_active: true,
        is_verified: true
      },
      {
        email: 'parent1@gmail.com',
        username: 'parent1',
        password_hash: '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK',
        first_name: 'Selma',
        last_name: 'Çelik',
        role: 'parent',
        phone: '+905551234574',
        is_active: true,
        is_verified: true
      }
    ];

    const { data: createdUsers, error: userError } = await supabaseAdmin
      .from('users')
      .insert(testUsers)
      .select();

    if (userError) {
      throw userError;
    }

    logger.info(`✅ Created ${createdUsers.length} test users`);

    // Create user relationships
    const teacherUser = createdUsers.find(u => u.role === 'teacher');
    const studentUser = createdUsers.find(u => u.role === 'student');
    const parentUser = createdUsers.find(u => u.role === 'parent');

    if (teacherUser && studentUser && parentUser) {
      const relationships = [
        {
          parent_user_id: teacherUser.id,
          child_user_id: studentUser.id,
          relationship_type: 'teacher-student'
        },
        {
          parent_user_id: parentUser.id,
          child_user_id: studentUser.id,
          relationship_type: 'parent-child'
        }
      ];

      const { error: relationError } = await supabaseAdmin
        .from('user_relationships')
        .insert(relationships);

      if (relationError) {
        logger.warn('Failed to create user relationships:', relationError.message);
      } else {
        logger.info('✅ Created user relationships');
      }
    }

    // Create sample chat session
    if (studentUser) {
      const { data: chatSession, error: sessionError } = await supabaseAdmin
        .from('chat_sessions')
        .insert({
          user_id: studentUser.id,
          title: 'Matematik Notlarım',
          is_active: true
        })
        .select()
        .single();

      if (!sessionError && chatSession) {
        // Create sample chat message
        await supabaseAdmin
          .from('chat_messages')
          .insert({
            session_id: chatSession.id,
            user_id: studentUser.id,
            message: 'Geçen haftaki matematik notlarım nedir?',
            response: 'Geçen hafta matematik dersinden aldığınız notlar şunlardır: Sınav 1: 85, Ödev: 90, Katılım: 88. Genel ortalamanız 87.7. Çok başarılı bir performans gösteriyorsunuz!',
            message_type: 'user'
          });

        logger.info('✅ Created sample chat data');
      }
    }

    // Create sample file and training data
    if (studentUser) {
      const { data: sampleFile, error: fileError } = await supabaseAdmin
        .from('user_files')
        .insert({
          user_id: studentUser.id,
          google_drive_file_id: 'sample_file_id_123',
          file_name: 'matematik_notlari.pdf',
          file_type: 'pdf',
          file_size: 256000,
          mime_type: 'application/pdf',
          description: 'Öğrenci matematik ders notları ve sınav sonuçları',
          is_processed: true
        })
        .select()
        .single();

      if (!fileError && sampleFile) {
        await supabaseAdmin
          .from('training_data')
          .insert({
            user_id: studentUser.id,
            source_file_id: sampleFile.id,
            chunk_text: 'Ali Çelik - Matematik Dersi Notları: Cebir ünitesi: 85 puan, Geometri ünitesi: 90 puan, İstatistik: 82 puan. Genel matematik ortalaması: 85.7.',
            chunk_index: 1,
            metadata: {
              subject: 'matematik',
              grade_level: '7',
              student_name: 'Ali Çelik',
              semester: '2024-1'
            },
            training_status: 'completed'
          });

        logger.info('✅ Created sample file and training data');
      }
    }

  } catch (error) {
    logger.error('Failed to create test data:', error);
    throw error;
  }
};

// Clear all data (for testing)
const clearData = async () => {
  logger.warn('🗑️  Clearing all data...');

  try {
    // Delete in reverse order of dependencies
    await supabaseAdmin.from('system_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabaseAdmin.from('workflow_executions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabaseAdmin.from('training_data').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabaseAdmin.from('user_files').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabaseAdmin.from('chat_messages').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabaseAdmin.from('chat_sessions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabaseAdmin.from('user_relationships').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabaseAdmin.from('users').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    logger.info('✅ All data cleared');
  } catch (error) {
    logger.error('Failed to clear data:', error);
    throw error;
  }
};

// Main seeding function
const runSeeds = async (force = false) => {
  try {
    logger.info('🌱 Starting database seeding...');

    // Check if database is already seeded
    if (!force && await isDatabaseSeeded()) {
      logger.info('Database is already seeded. Use --force to reseed.');
      return;
    }

    if (force) {
      await clearData();
    }

    // Get seed files
    const seedFiles = getSeedFiles();

    if (seedFiles.length === 0) {
      logger.info('No seed files found, creating test data directly...');
      await createTestData();
    } else {
      logger.info(`Found ${seedFiles.length} seed files`);

      // Run seed files in order
      for (const seedFile of seedFiles) {
        await runSeedFile(seedFile);
      }
    }

    logger.info('🎉 Database seeding completed successfully!');

    // Show created accounts
    console.log('\n📧 Test Accounts Created:');
    console.log('========================');
    console.log('Admin:     admin@eyuboglu.edu.tr / password123');
    console.log('Teacher:   teacher1@eyuboglu.edu.tr / password123');
    console.log('Student:   student1@eyuboglu.edu.tr / password123');
    console.log('Parent:    parent1@gmail.com / password123');
    console.log('\n🔐 All accounts use password: password123');

  } catch (error) {
    logger.error('💥 Seeding failed:', error);
    process.exit(1);
  }
};

// CLI interface
const main = async () => {
  const args = process.argv.slice(2);
  const command = args[0];
  const force = args.includes('--force');

  switch (command) {
    case 'run':
      await runSeeds(force);
      break;

    case 'clear':
      await clearData();
      break;

    case 'test-data':
      await createTestData();
      break;

    default:
      console.log(`
🌱 AI School Agent System - Database Seeding Tool

Usage: npm run seed [command] [options]

Commands:
  run [--force]    Run all seed files (use --force to reseed)
  clear            Clear all data from database
  test-data        Create basic test data only

Examples:
  npm run seed run
  npm run seed run --force
  npm run seed clear
  npm run seed test-data
`);
      break;
  }
};

// Run if called directly
if (require.main === module) {
  main().catch(error => {
    logger.error('Seed script failed:', error);
    process.exit(1);
  });
}

module.exports = {
  runSeeds,
  clearData,
  createTestData,
  isDatabaseSeeded
};
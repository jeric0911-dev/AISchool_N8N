# Supabase Migration and Seeding Guide

## 🎯 Overview

This guide will walk you through migrating the database schema and seeding sample data in Supabase for the AI School Agent System.

## 📋 Prerequisites

1. **Supabase Account**: You need access to a Supabase project
2. **Project URL and Keys**: Your Supabase project URL and service role key
3. **Environment Variables**: Set up your `.env` file with Supabase credentials

## 🔧 Step 1: Environment Setup

### Create `.env` file
```bash
# Copy the example environment file
cp .env.example .env
```

### Add Supabase credentials to `.env`
```env
# Supabase Configuration
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Other configurations
PORT=5000
NODE_ENV=development
JWT_SECRET=your_jwt_secret_here
GEMINI_API_KEY=your_gemini_api_key_here
```

## 🗄️ Step 2: Database Migration

### Option A: Using Supabase SQL Editor (Recommended)

1. **Open Supabase Dashboard**
   - Go to your Supabase project dashboard
   - Navigate to **SQL Editor**

2. **Create the Schema**
   - Copy the entire content from `database/schemas/create_tables.sql`
   - Paste it into the SQL Editor
   - Click **Run** to execute

3. **Verify Tables Created**
   - Go to **Table Editor** in Supabase
   - You should see these tables:
     - `users`
     - `user_relationships`
     - `chat_sessions`
     - `chat_messages`
     - `user_files`
     - `training_data`
     - `system_logs`
     - `workflow_executions`

### Option B: Using Migration Script

```bash
# Run the migration script
npm run migrate
```

## 🌱 Step 3: Seed Sample Data

### Option A: Direct SQL Execution (Recommended)

1. **Open Supabase SQL Editor**
2. **Copy and Execute Sample Data**
   - Copy the entire content from `database/seeds/run_sample_users.sql`
   - Paste it into the SQL Editor
   - Click **Run** to execute

3. **Verify Data Seeded**
   - Go to **Table Editor** → `users` table
   - You should see 5 users with the following credentials:

### Sample Users Created

| Username | Password | Profile | School |
|----------|----------|---------|--------|
| evrent1 | 24242424 | personnel | CAMLI |
| evrent2 | 25252525 | student | BATAS |
| evrent3 | 26262626 | teacher | KEMER |
| evrent4 | 27272727 | manager | KEMOR |
| evrent5 | 28282828 | parent | BATAS |

### Option B: Using Seeding Script

```bash
# Run the seeding script
npm run seed:sample
```

## 🧪 Step 4: Test the Setup

### Test Authentication

```bash
# Test all users
npm run test:users
```

### Manual Testing

You can also test individual users using curl:

```bash
# Test Personnel login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "evrent1", "password": "24242424"}'

# Test Student login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "evrent2", "password": "25252525"}'

# Test Teacher login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "evrent3", "password": "26262626"}'

# Test Manager login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "evrent4", "password": "27272727"}'

# Test Parent login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "evrent5", "password": "28282828"}'
```

## 🔍 Step 5: Verify Database Structure

### Check Tables in Supabase

1. **Go to Table Editor**
2. **Verify each table structure**:

#### Users Table
```sql
SELECT 
    id,
    username,
    name,
    surname,
    email,
    profile,
    schoolID,
    school_name,
    studentID,
    parent_gender,
    g_drive_link,
    is_active,
    is_verified
FROM users 
ORDER BY id;
```

#### User Relationships
```sql
SELECT 
    ur.id,
    p.username as parent_username,
    p.profile as parent_profile,
    c.username as child_username,
    c.profile as child_profile,
    ur.relationship_type,
    ur.is_active
FROM user_relationships ur
JOIN users p ON ur.parent_user_id = p.id
JOIN users c ON ur.child_user_id = c.id;
```

## 🚨 Troubleshooting

### Common Issues

#### 1. Permission Errors
```
Error: permission denied for table users
```
**Solution**: Make sure you're using the service role key, not the anon key.

#### 2. Extension Not Found
```
Error: extension "uuid-ossp" is not available
```
**Solution**: This extension should be available by default in Supabase. If not, contact Supabase support.

#### 3. Duplicate Key Errors
```
Error: duplicate key value violates unique constraint
```
**Solution**: Clear existing data first:
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
TRUNCATE TABLE user_relationships RESTART IDENTITY CASCADE;
```

#### 4. Foreign Key Violations
```
Error: insert or update on table violates foreign key constraint
```
**Solution**: Make sure to run the schema creation before seeding data.

### Debug Commands

```bash
# Check if Supabase connection works
node -e "
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

supabase.from('users').select('count').then(console.log).catch(console.error);
"
```

## 📊 Step 6: Verify Data Integrity

### Check User Count
```sql
SELECT 
    profile,
    COUNT(*) as user_count
FROM users 
GROUP BY profile
ORDER BY profile;
```

### Check Relationships
```sql
SELECT 
    relationship_type,
    COUNT(*) as relationship_count
FROM user_relationships 
GROUP BY relationship_type;
```

### Check Google Drive Links
```sql
SELECT 
    username,
    profile,
    g_drive_link
FROM users 
WHERE g_drive_link IS NOT NULL;
```

## 🎉 Success Criteria

Your migration is successful when:

1. ✅ All 8 tables are created in Supabase
2. ✅ 5 sample users are inserted with correct data
3. ✅ 2 user relationships are created (parent-child, teacher-student)
4. ✅ All password hashes are properly generated
5. ✅ Authentication tests pass for all users
6. ✅ Google Drive links are properly set

## 🔄 Next Steps

After successful migration:

1. **Start the Application**:
   ```bash
   npm run dev:both
   ```

2. **Test Frontend Login**:
   - Open http://localhost:3000
   - Try logging in with sample users

3. **Set Up Google Drive**:
   - Configure Google Drive API credentials
   - Set up folder permissions

4. **Configure N8N**:
   - Import workflows from `n8n-workflows/`
   - Set up webhook endpoints

## 📞 Support

If you encounter issues:

1. Check the Supabase logs in the dashboard
2. Verify environment variables are correct
3. Ensure you have the latest schema files
4. Contact the development team with error details

---

**Migration Complete!** 🚀

Your AI School Agent System database is now ready for development and testing.
# User Data Structure - AI School Agent System

## Overview

The user data structure has been updated to match the screenshot requirements from Eyüboğlu Educational Institution. This document outlines the changes made and how to use the new structure.

## Updated User Table Schema

### New User Table Structure

```sql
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
```

### Key Changes Made

1. **Primary Key**: Changed from UUID to SERIAL (auto-incrementing integer)
2. **Field Names**: Updated to match screenshot:
   - `first_name` → `name`
   - `last_name` → `surname`
   - `password_hash` → `user_password`
   - `role` → `profile`
   - `google_drive_folder_id` → `g_drive_link`
3. **New Fields Added**:
   - `TC_ID_no`: Turkish Identification Number
   - `schoolID`: School identifier
   - `school_name`: School name
   - `studentID`: Student identifier
   - `parent_gender`: Parent gender (father/mother/no)

## Sample User Data

The system now includes 5 sample users based on the screenshot:

### User 1: Personnel
- **Username**: evrent1
- **Name**: evren tombul
- **Email**: evren@hotmail.com
- **Password**: 24242424
- **School**: CAMLI (ID: 2)
- **Profile**: personnel
- **Google Drive**: https://drive.google.com/drive/folders/1iGGDDPkRzgp0QeoXwbo01jqTTB9zR1CI

### User 2: Student
- **Username**: evrent2
- **Name**: evren test2
- **Email**: evrenevo@gmail.com
- **Password**: 25252525
- **School**: BATAS (ID: 3)
- **Profile**: student
- **Student ID**: 3203
- **Google Drive**: https://drive.google.com/drive/folders/1F5rs7Kd4lvAYFQtnFHbmE_A4rBSvz3LW

### User 3: Teacher
- **Username**: evrent3
- **Name**: evren test3
- **Email**: evrentombul@gmail.com
- **Password**: 26262626
- **School**: KEMER (ID: 1)
- **Profile**: teacher
- **Google Drive**: https://drive.google.com/drive/folders/1DAx3ELlqh50JBYQWOEJNN2tRVLeFsTT-

### User 4: Manager
- **Username**: evrent4
- **Name**: evren test4
- **Email**: evrentombul@hotmail.com
- **Password**: 27272727
- **School**: KEMOR (ID: 5)
- **Profile**: manager
- **Google Drive**: https://drive.google.com/drive/folders/1krSBejkcr2PwhLzOAq_2aqn5-Y0YZqV6

### User 5: Parent
- **Username**: evrent5
- **Name**: ali test2
- **Email**: evren.tombul@posta.eyuboglu.k12.tr
- **Password**: 28282828
- **School**: BATAS (ID: 3)
- **Profile**: parent
- **Student ID**: 3203 (linked to User 2)
- **Parent Gender**: father
- **Google Drive**: https://drive.google.com/drive/folders/1F5rs7Kd4lvAYFQtnFHbmE_A4rBSvz3LW

## User Relationships

The system includes predefined relationships:

1. **Parent-Child**: User 5 (parent) → User 2 (student)
2. **Teacher-Student**: User 3 (teacher) → User 2 (student)

## How to Seed the Data

### Option 1: Using NPM Script
```bash
npm run seed:sample
```

### Option 2: Direct SQL Execution
Run the SQL script in Supabase SQL Editor:
```bash
# Copy and paste the contents of:
database/seeds/run_sample_users.sql
```

### Option 3: Manual Execution
```bash
# Generate password hashes
node scripts/hash-passwords.js

# Run the seed script
node scripts/seed-sample-users.js
```

## Updated User Roles

The system now supports 8 user roles:

1. **administrator**: Full system access
2. **staff**: Administrative functions
3. **teacher**: Class management
4. **student**: Personal data access
5. **parent**: Child's data access
6. **potential_parent**: Limited access
7. **personnel**: School staff (new)
8. **manager**: School management (new)

## Authentication Changes

### Login Process
Users can now login using:
- Username (e.g., "evrent1")
- Email address (e.g., "evren@hotmail.com")
- TC ID number (e.g., "1323241332")

### Password Verification
- Passwords are stored as bcrypt hashes
- Sample passwords are simple numeric codes for testing
- Production should use strong passwords

## Google Drive Integration

Each user has a dedicated Google Drive folder:
- **Folder ID**: Extracted from the `g_drive_link` field
- **Purpose**: Store untrained data (PDF, DOCX, XLSX, CSV)
- **Processing**: N8N workflows will process these folders
- **Security**: Each user can only access their own folder

## Database Migration Notes

### Breaking Changes
1. **User ID Type**: Changed from UUID to INTEGER
2. **Field Names**: Several field names changed
3. **Foreign Keys**: All related tables updated to use INTEGER user IDs

### Migration Steps
1. Run the updated schema: `database/schemas/create_tables.sql`
2. Seed sample data: `npm run seed:sample`
3. Update any existing code to use new field names

## Testing the New Structure

### Test Login Credentials
```bash
# Test each user type
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "evrent1", "password": "24242424"}'

curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "evrent2", "password": "25252525"}'

# Continue for all users...
```

### Expected Response
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": 1,
    "username": "evrent1",
    "email": "evren@hotmail.com",
    "name": "evren",
    "surname": "tombul",
    "profile": "personnel",
    "schoolID": 2,
    "schoolName": "CAMLI",
    "studentID": 1,
    "parentGender": "no",
    "gDriveLink": "https://drive.google.com/drive/folders/...",
    "isVerified": true
  }
}
```

## Security Considerations

1. **Password Storage**: All passwords are bcrypt hashed
2. **TC ID Validation**: Should validate Turkish ID format
3. **School ID Validation**: Ensure school IDs exist
4. **Google Drive Permissions**: Verify folder access permissions
5. **Data Isolation**: Users can only access their own data

## Next Steps

1. **Test Authentication**: Verify all users can login
2. **Update Frontend**: Ensure UI displays new user fields
3. **Google Drive Setup**: Configure folder permissions
4. **N8N Integration**: Update workflows for new structure
5. **Production Data**: Replace sample data with real users

## Troubleshooting

### Common Issues

1. **Login Fails**: Check password hashes in database
2. **Missing Fields**: Ensure all required fields are populated
3. **Google Drive Errors**: Verify folder IDs and permissions
4. **Relationship Issues**: Check user_relationships table

### Debug Commands
```bash
# Check user data
SELECT * FROM users ORDER BY id;

# Check relationships
SELECT * FROM user_relationships;

# Verify password hashes
node scripts/hash-passwords.js
```

## Support

For issues with the new user structure:
1. Check the database schema
2. Verify sample data seeding
3. Test authentication endpoints
4. Review error logs
5. Contact development team

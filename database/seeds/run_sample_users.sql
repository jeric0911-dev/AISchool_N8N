-- Run this script in Supabase SQL Editor to seed sample users
-- Based on the screenshot data provided

-- Clear existing data (optional - uncomment if needed)
-- TRUNCATE TABLE users RESTART IDENTITY CASCADE;

-- Insert sample users
INSERT INTO users (
    username, 
    name, 
    surname, 
    email, 
    user_password, 
    TC_ID_no, 
    schoolID, 
    school_name, 
    profile, 
    studentID, 
    parent_gender, 
    g_drive_link,
    is_active,
    is_verified
) VALUES 
-- User 1: Personnel
(
    'evrent1',
    'evren',
    'tombul',
    'evren@hotmail.com',
    '$2a$12$2vPtFv3aLF/AJHjg636M/OE78u/lu3sEUYGLHvYRBy1LA6KQdwUQW', -- bcrypt hash for '24242424'
    '1323241332',
    2,
    'CAMLI',
    'personnel',
    1,
    'no',
    'https://drive.google.com/drive/folders/1iGGDDPkRzgp0QeoXwbo01jqTTB9zR1CI?usp=drive_link',
    true,
    true
),

-- User 2: Student
(
    'evrent2',
    'evren',
    'test2',
    'evrenevo@gmail.com',
    '$2a$12$2v5b.0VUZXxfMzp3cUWHD.BZPtOro0SU04hhxK4VflLY2SRRI35IG', -- bcrypt hash for '25252525'
    '3213213442',
    3,
    'BATAS',
    'student',
    3203,
    'no',
    'https://drive.google.com/drive/folders/1F5rs7Kd4lvAYFQtnFHbmE_A4rBSvz3LW?usp=drive_link',
    true,
    true
),

-- User 3: Teacher
(
    'evrent3',
    'evren',
    'test3',
    'evrentombul@gmail.com',
    '$2a$12$gW5zdunpwU70f57w8piXXepLw8bjORmi.XjB0mytzAY.twGd0O0kC', -- bcrypt hash for '26262626'
    '4324233234',
    1,
    'KEMER',
    'teacher',
    1,
    'no',
    'https://drive.google.com/drive/folders/1DAx3ELlqh50JBYQWOEJNN2tRVLeFsTT-?usp=drive_link',
    true,
    true
),

-- User 4: Manager
(
    'evrent4',
    'evren',
    'test4',
    'evrentombul@hotmail.com',
    '$2a$12$QA8fqvht3NS0zkpRh4USteiJKzDY1lZYrH2Kbp6WGX11nLYjh6drS', -- bcrypt hash for '27272727'
    '3232876813',
    5,
    'KEMOR',
    'manager',
    1,
    'no',
    'https://drive.google.com/drive/folders/1krSBejkcr2PwhLzOAq_2aqn5-Y0YZqV6?usp=drive_link',
    true,
    true
),

-- User 5: Parent
(
    'evrent5',
    'ali',
    'test2',
    'evren.tombul@posta.eyuboglu.k12.tr',
    '$2a$12$5qt6NxRXntLbj/Frrv402e.7FuF0c2SY344ZEf.agZ0k15jfj/w16', -- bcrypt hash for '28282828'
    '3242663833',
    3,
    'BATAS',
    'parent',
    3203,
    'father',
    'https://drive.google.com/drive/folders/1F5rs7Kd4lvAYFQtnFHbmE_A4rBSvz3LW?usp=drive_link',
    true,
    true
);

-- Create user relationships based on the data
-- Parent-Child relationship: User 5 (parent) -> User 2 (student)
INSERT INTO user_relationships (
    parent_user_id,
    child_user_id,
    relationship_type,
    is_active
) VALUES 
(5, 2, 'parent-child', true);

-- Teacher-Student relationship: User 3 (teacher) -> User 2 (student)
INSERT INTO user_relationships (
    parent_user_id,
    child_user_id,
    relationship_type,
    is_active
) VALUES 
(3, 2, 'teacher-student', true);

-- Display the inserted data
SELECT 
    id,
    username,
    name,
    surname,
    email,
    TC_ID_no,
    schoolID,
    school_name,
    profile,
    studentID,
    parent_gender,
    g_drive_link
FROM users 
ORDER BY id;

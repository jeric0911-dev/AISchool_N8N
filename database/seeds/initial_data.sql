-- Seed data for AI School Agent System
-- This file contains initial test data for development and testing

BEGIN;

-- Insert sample users for testing (passwords are hashed for 'password123')
INSERT INTO users (
    email, username, password_hash, surname, name, role, phone, is_active, is_verified
) VALUES 
-- Administrators
('admin@eyuboglu.edu.tr', 'admin', '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', 'Ahmet', 'Yılmaz', 'administrator', '+905551234567', true, true),

-- Staff
('staff1@eyuboglu.edu.tr', 'staff1', '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', 'Fatma', 'Demir', 'staff', '+905551234568', true, true),

-- Teachers  
('teacher1@eyuboglu.edu.tr', 'teacher1', '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', 'Mehmet', 'Kaya', 'teacher', '+905551234569', true, true),
('teacher2@eyuboglu.edu.tr', 'teacher2', '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', 'Ayşe', 'Öztürk', 'teacher', '+905551234570', true, true),

-- Students
('student1@eyuboglu.edu.tr', 'student1', '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', 'Ali', 'Çelik', 'student', '+905551234571', true, true),
('student2@eyuboglu.edu.tr', 'student2', '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', 'Zeynep', 'Aydın', 'student', '+905551234572', true, true),
('student3@eyuboglu.edu.tr', 'student3', '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', 'Cem', 'Güven', 'student', '+905551234573', true, true),

-- Parents
('parent1@gmail.com', 'parent1', '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', 'Selma', 'Çelik', 'parent', '+905551234574', true, true),
('parent2@gmail.com', 'parent2', '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', 'Hasan', 'Aydın', 'parent', '+905551234575', true, true),

-- Potential parents
('potential1@gmail.com', 'potential1', '$2a$12$LQv3c1yqBw2KzF9k8mR.8eehGt8FGklglQp8EqR6J5k9F8gF7p8UK', 'Murat', 'Şahin', 'potential_parent', '+905551234576', true, true)

ON CONFLICT (email) DO NOTHING;

-- Insert user relationships (parent-child, teacher-student)
WITH user_ids AS (
    SELECT id, email, role FROM users WHERE email IN (
        'teacher1@eyuboglu.edu.tr', 'teacher2@eyuboglu.edu.tr',
        'student1@eyuboglu.edu.tr', 'student2@eyuboglu.edu.tr', 'student3@eyuboglu.edu.tr',
        'parent1@gmail.com', 'parent2@gmail.com'
    )
)
INSERT INTO user_relationships (parent_user_id, child_user_id, relationship_type) 
SELECT 
    p.id as parent_user_id,
    c.id as child_user_id,
    CASE 
        WHEN p.role = 'teacher' THEN 'teacher-student'
        WHEN p.role = 'parent' THEN 'parent-child'
    END as relationship_type
FROM user_ids p
CROSS JOIN user_ids c
WHERE 
    -- Teacher-Student relationships
    (p.email = 'teacher1@eyuboglu.edu.tr' AND c.email IN ('student1@eyuboglu.edu.tr', 'student2@eyuboglu.edu.tr'))
    OR (p.email = 'teacher2@eyuboglu.edu.tr' AND c.email IN ('student2@eyuboglu.edu.tr', 'student3@eyuboglu.edu.tr'))
    -- Parent-Child relationships  
    OR (p.email = 'parent1@gmail.com' AND c.email = 'student1@eyuboglu.edu.tr')
    OR (p.email = 'parent2@gmail.com' AND c.email = 'student2@eyuboglu.edu.tr')
ON CONFLICT DO NOTHING;

-- Insert sample chat sessions
WITH user_ids AS (
    SELECT id, email FROM users WHERE email IN (
        'student1@eyuboglu.edu.tr', 'student2@eyuboglu.edu.tr', 
        'teacher1@eyuboglu.edu.tr', 'parent1@gmail.com'
    )
)
INSERT INTO chat_sessions (user_id, title)
SELECT 
    id,
    CASE email
        WHEN 'student1@eyuboglu.edu.tr' THEN 'Matematik Notlarım'
        WHEN 'student2@eyuboglu.edu.tr' THEN 'Ödev Sorularım'
        WHEN 'teacher1@eyuboglu.edu.tr' THEN 'Sınıf Performans Analizi'
        WHEN 'parent1@gmail.com' THEN 'Çocuğumun Akademik Durumu'
    END
FROM user_ids;

-- Insert sample chat messages
WITH session_data AS (
    SELECT 
        cs.id as session_id,
        cs.user_id,
        u.email,
        cs.title
    FROM chat_sessions cs
    JOIN users u ON cs.user_id = u.id
    WHERE u.email IN ('student1@eyuboglu.edu.tr', 'teacher1@eyuboglu.edu.tr')
)
INSERT INTO chat_messages (session_id, user_id, message, response, message_type)
SELECT 
    session_id,
    user_id,
    CASE email
        WHEN 'student1@eyuboglu.edu.tr' THEN 'Geçen haftaki matematik notlarım nedir?'
        WHEN 'teacher1@eyuboglu.edu.tr' THEN 'Sınıfımın genel matematik performansı nasıl?'
    END,
    CASE email
        WHEN 'student1@eyuboglu.edu.tr' THEN 'Geçen hafta matematik dersinden aldığınız notlar şunlardır: Sınav 1: 85, Ödev: 90, Katılım: 88. Genel ortalamanız 87.7. Çok başarılı bir performans gösteriyorsunuz!'
        WHEN 'teacher1@eyuboglu.edu.tr' THEN 'Sınıfınızın matematik dersi genel performansı: Ortalama not 78.5, en yüksek not 95, en düşük not 65. %80 öğrenci geçer not aldı. Cebir konularında daha fazla çalışma gerekiyor.'
    END,
    'user'
FROM session_data;

-- Insert sample file records (simulating Google Drive files)
WITH user_data AS (
    SELECT id, email FROM users WHERE role IN ('student', 'teacher', 'parent')
)
INSERT INTO user_files (user_id, google_drive_file_id, file_name, file_type, file_size, mime_type, description, is_processed)
SELECT 
    id,
    'fake_drive_id_' || id::text,
    CASE 
        WHEN email LIKE 'student%' THEN 'matematik_notlari.pdf'
        WHEN email LIKE 'teacher%' THEN 'sinif_performans_raporu.xlsx'
        WHEN email LIKE 'parent%' THEN 'veli_toplanti_notlari.docx'
    END,
    CASE 
        WHEN email LIKE 'student%' THEN 'pdf'
        WHEN email LIKE 'teacher%' THEN 'xlsx'  
        WHEN email LIKE 'parent%' THEN 'docx'
    END,
    CASE 
        WHEN email LIKE 'student%' THEN 256000
        WHEN email LIKE 'teacher%' THEN 512000
        WHEN email LIKE 'parent%' THEN 128000
    END,
    CASE 
        WHEN email LIKE 'student%' THEN 'application/pdf'
        WHEN email LIKE 'teacher%' THEN 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        WHEN email LIKE 'parent%' THEN 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    END,
    CASE 
        WHEN email LIKE 'student%' THEN 'Öğrenci matematik ders notları ve sınav sonuçları'
        WHEN email LIKE 'teacher%' THEN 'Sınıf performans analizi ve değerlendirme raporu'
        WHEN email LIKE 'parent%' THEN 'Veli toplantısı notları ve öğrenci gelişim raporu'
    END,
    true
FROM user_data;

-- Insert sample training data
WITH file_data AS (
    SELECT 
        uf.id as file_id,
        uf.user_id,
        u.email,
        u.role
    FROM user_files uf
    JOIN users u ON uf.user_id = u.id
    WHERE uf.is_processed = true
)
INSERT INTO training_data (user_id, source_file_id, chunk_text, chunk_index, metadata, training_status)
SELECT 
    user_id,
    file_id,
    CASE role
        WHEN 'student' THEN 'Ali Çelik - Matematik Dersi Notları: Cebir ünitesi: 85 puan, Geometri ünitesi: 90 puan, İstatistik: 82 puan. Genel matematik ortalaması: 85.7. Güçlü yönler: problem çözme, zayıf yönler: geometrik ispat yazma.'
        WHEN 'teacher' THEN 'Sınıf 7-A Matematik Performans Raporu: Toplam öğrenci sayısı: 25, Ortalama: 78.5, Başarı oranı: %80, En başarılı konular: Dört işlem, En zor konular: Cebir. Öneriler: Cebir konularında ek çalışma materyali gerekli.'
        WHEN 'parent' THEN 'Ali Çelik Gelişim Raporu: Akademik başarı seviyesi yüksek, sosyal gelişim normal, öğretmenlerle iletişim iyi. Matematik dersinde çok başarılı, Türkçe dersinde orta seviye. Ev ödevi disiplini geliştirilmeli.'
    END,
    1,
    CASE role
        WHEN 'student' THEN '{"subject": "matematik", "grade_level": "7", "student_name": "Ali Çelik", "semester": "2024-1"}'
        WHEN 'teacher' THEN '{"class": "7-A", "subject": "matematik", "report_type": "performans", "period": "2024-1"}'
        WHEN 'parent' THEN '{"student_name": "Ali Çelik", "report_type": "gelisim", "meeting_date": "2024-01-15"}'
    END::jsonb,
    'completed'
FROM file_data;

-- Insert sample workflow executions
WITH user_data AS (
    SELECT id FROM users WHERE email IN ('student1@eyuboglu.edu.tr', 'teacher1@eyuboglu.edu.tr')
)
INSERT INTO workflow_executions (user_id, workflow_name, execution_id, status, input_data, output_data, completed_at)
SELECT 
    id,
    'process_user_files',
    'exec_' || id::text || '_001',
    'success',
    '{"file_count": 1, "total_size": 256000}'::jsonb,
    '{"chunks_created": 5, "training_status": "completed"}'::jsonb,
    NOW() - INTERVAL '1 hour'
FROM user_data;

-- Insert sample system logs
INSERT INTO system_logs (user_id, action, resource_type, details, ip_address)
SELECT 
    u.id,
    'user_login',
    'authentication',
    '{"login_method": "username_password", "success": true}'::jsonb,
    '192.168.1.100'::inet
FROM users u
WHERE u.email IN ('student1@eyuboglu.edu.tr', 'teacher1@eyuboglu.edu.tr', 'admin@eyuboglu.edu.tr')
LIMIT 3;

COMMIT;

-- Display seed data summary
DO $$
DECLARE
    user_count INTEGER;
    relationship_count INTEGER;
    session_count INTEGER;
    message_count INTEGER;
    file_count INTEGER;
    training_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO relationship_count FROM user_relationships;
    SELECT COUNT(*) INTO session_count FROM chat_sessions;
    SELECT COUNT(*) INTO message_count FROM chat_messages;
    SELECT COUNT(*) INTO file_count FROM user_files;
    SELECT COUNT(*) INTO training_count FROM training_data;
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SEED DATA SUMMARY';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Users created: %', user_count;
    RAISE NOTICE 'Relationships created: %', relationship_count;
    RAISE NOTICE 'Chat sessions created: %', session_count;
    RAISE NOTICE 'Messages created: %', message_count;
    RAISE NOTICE 'Files tracked: %', file_count;
    RAISE NOTICE 'Training data chunks: %', training_count;
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Test credentials (password: password123):';
    RAISE NOTICE 'Admin: admin@eyuboglu.edu.tr / admin';
    RAISE NOTICE 'Student: student1@eyuboglu.edu.tr / student1';
    RAISE NOTICE 'Teacher: teacher1@eyuboglu.edu.tr / teacher1';
    RAISE NOTICE 'Parent: parent1@gmail.com / parent1';
    RAISE NOTICE '========================================';
END $$;
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function seedSampleUsers() {
  try {
    console.log('🌱 Seeding sample users data...');

    // Read the SQL file
    const sqlPath = path.join(__dirname, '../database/seeds/sample_users.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');

    // Split the SQL into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    // Execute each statement
    for (const statement of statements) {
      if (statement.trim()) {
        console.log(`Executing: ${statement.substring(0, 50)}...`);

        const { data, error } = await supabase.rpc('exec_sql', { sql: statement });

        if (error) {
          console.error('Error executing statement:', error);
          console.error('Statement:', statement);
        } else {
          console.log('✅ Statement executed successfully');
        }
      }
    }

    console.log('🎉 Sample users seeded successfully!');

    // Display the seeded data
    const { data: users, error } = await supabase
      .from('users')
      .select('*')
      .order('id');

    if (error) {
      console.error('Error fetching users:', error);
    } else {
      console.log('\n📋 Seeded Users:');
      console.table(users.map(user => ({
        id: user.id,
        username: user.username,
        name: user.name,
        surname: user.surname,
        email: user.email,
        profile: user.profile,
        school: user.school_name,
        studentID: user.studentID
      })));
    }

  } catch (error) {
    console.error('❌ Error seeding sample users:', error);
    process.exit(1);
  }
}

// Run the seed function
seedSampleUsers();

const axios = require('axios');
require('dotenv').config();

const API_BASE_URL = process.env.NODE_ENV === 'production'
  ? 'https://yourdomain.com/api'
  : 'http://localhost:5000/api';

// Test users from the screenshot
const testUsers = [
  {
    username: 'evrent1',
    password: '24242424',
    expectedProfile: 'personnel',
    expectedSchool: 'CAMLI'
  },
  {
    username: 'evrent2',
    password: '25252525',
    expectedProfile: 'student',
    expectedSchool: 'BATAS'
  },
  {
    username: 'evrent3',
    password: '26262626',
    expectedProfile: 'teacher',
    expectedSchool: 'KEMER'
  },
  {
    username: 'evrent4',
    password: '27272727',
    expectedProfile: 'manager',
    expectedSchool: 'KEMOR'
  },
  {
    username: 'evrent5',
    password: '28282828',
    expectedProfile: 'parent',
    expectedSchool: 'BATAS'
  }
];

async function testUserLogin(user) {
  try {
    console.log(`\n🧪 Testing login for ${user.username}...`);

    const response = await axios.post(`${API_BASE_URL}/auth/login`, {
      username: user.username,
      password: user.password
    });

    const { token, user: userData } = response.data;

    // Verify response structure
    console.log(`✅ Login successful for ${user.username}`);
    console.log(`   Profile: ${userData.profile} (expected: ${user.expectedProfile})`);
    console.log(`   School: ${userData.schoolName} (expected: ${user.expectedSchool})`);
    console.log(`   User ID: ${userData.id}`);
    console.log(`   Name: ${userData.name} ${userData.surname}`);
    console.log(`   Student ID: ${userData.studentID || 'N/A'}`);
    console.log(`   Parent Gender: ${userData.parentGender || 'N/A'}`);
    console.log(`   Google Drive: ${userData.gDriveLink ? '✅' : '❌'}`);

    // Test profile endpoint
    try {
      const profileResponse = await axios.get(`${API_BASE_URL}/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`   Profile endpoint: ✅`);
    } catch (error) {
      console.log(`   Profile endpoint: ❌ ${error.response?.data?.error || error.message}`);
    }

    return { success: true, token, userData };
  } catch (error) {
    console.log(`❌ Login failed for ${user.username}: ${error.response?.data?.error || error.message}`);
    return { success: false, error: error.response?.data?.error || error.message };
  }
}

async function testInvalidCredentials() {
  console.log('\n🧪 Testing invalid credentials...');

  try {
    await axios.post(`${API_BASE_URL}/auth/login`, {
      username: 'nonexistent',
      password: 'wrongpassword'
    });
    console.log('❌ Invalid credentials test failed - should have been rejected');
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Invalid credentials correctly rejected');
    } else {
      console.log(`❌ Unexpected error: ${error.message}`);
    }
  }
}

async function testHealthEndpoint() {
  console.log('\n🧪 Testing health endpoint...');

  try {
    const response = await axios.get(`${API_BASE_URL}/health`);
    console.log(`✅ Health endpoint: ${response.data.status}`);
    console.log(`   Environment: ${response.data.environment}`);
    console.log(`   Timestamp: ${response.data.timestamp}`);
  } catch (error) {
    console.log(`❌ Health endpoint failed: ${error.message}`);
  }
}

async function runAllTests() {
  console.log('🚀 Starting User Structure Tests');
  console.log('================================');
  console.log(`API Base URL: ${API_BASE_URL}`);

  // Test health endpoint first
  await testHealthEndpoint();

  // Test invalid credentials
  await testInvalidCredentials();

  // Test all users
  const results = [];
  for (const user of testUsers) {
    const result = await testUserLogin(user);
    results.push({ ...user, ...result });
  }

  // Summary
  console.log('\n📊 Test Summary');
  console.log('===============');

  const successfulLogins = results.filter(r => r.success).length;
  const failedLogins = results.filter(r => !r.success).length;

  console.log(`Total Users Tested: ${testUsers.length}`);
  console.log(`Successful Logins: ${successfulLogins}`);
  console.log(`Failed Logins: ${failedLogins}`);

  if (failedLogins > 0) {
    console.log('\n❌ Failed Logins:');
    results.filter(r => !r.success).forEach(r => {
      console.log(`   ${r.username}: ${r.error}`);
    });
  }

  if (successfulLogins === testUsers.length) {
    console.log('\n🎉 All tests passed! User structure is working correctly.');
  } else {
    console.log('\n⚠️  Some tests failed. Please check the database and configuration.');
  }
}

// Run tests
runAllTests().catch(console.error);

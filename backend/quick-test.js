#!/usr/bin/env node

require('dotenv').config();

console.log('🚀 Quick OpenAI API Test\n');

// Check if API key exists
if (!process.env.OPENAI_API_KEY) {
  console.log('❌ OPENAI_API_KEY not found in .env file');
  console.log('Please create a .env file with your OpenAI API key');
  process.exit(1);
}

console.log('✅ OpenAI API key found');

// Test the integration
async function quickTest() {
  try {
    const { generatePersonalizedResponse } = require('./config/google');
    
    console.log('🔄 Testing response generation...');
    
    const testContext = {
      role: 'student',
      name: 'Test User',
      email: 'test@example.com'
    };
    
    const response = await generatePersonalizedResponse(
      testContext,
      'Hello, can you help me with my studies?'
    );
    
    console.log('✅ Success! Response:');
    console.log('─'.repeat(40));
    console.log(response);
    console.log('─'.repeat(40));
    
    console.log('\n🎉 OpenAI API integration is working!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    
    if (error.message.includes('quota')) {
      console.log('\n💡 Check your OpenAI API usage and billing');
    } else if (error.message.includes('invalid_api_key')) {
      console.log('\n💡 Verify your OpenAI API key is correct');
    } else if (error.message.includes('rate_limit')) {
      console.log('\n💡 You may have hit rate limits, try again later');
    }
  }
}

quickTest(); 
#!/usr/bin/env node

require('dotenv').config();
const { testOpenAIConnection, generatePersonalizedResponse, analyzeFileContent } = require('./config/google');

async function testOpenAIIntegration() {
  console.log('🧪 Testing OpenAI Integration...\n');
  
  try {
    // Test 1: Check API key
    if (!process.env.OPENAI_API_KEY) {
      console.log('❌ OPENAI_API_KEY not found in environment variables');
      console.log('Please add OPENAI_API_KEY to your .env file');
      return;
    }
    
    console.log('✅ OPENAI_API_KEY found');
    console.log('🔑 API Key (first 10 chars):', process.env.OPENAI_API_KEY.substring(0, 10) + '...\n');
    
    // Test 2: Test API connection
    console.log('🔍 Testing OpenAI API Connection...\n');
    const connectionResult = await testOpenAIConnection();
    
    if (connectionResult.working) {
      console.log(`✅ OpenAI API is working!`);
      console.log(`🤖 Model: ${connectionResult.model}`);
      console.log(`📝 Test Response: "${connectionResult.response}"\n`);
    } else {
      console.log(`❌ OpenAI API connection failed: ${connectionResult.error}`);
      console.log('Please check your API key and account status');
      return;
    }
    
    // Test 3: Test response generation with context
    console.log('🤖 Testing Context-Aware Response Generation...\n');
    
    const testUserContext = {
      role: 'student',
      name: 'Test Student',
      email: 'student@example.com',
      trainingData: 'This is sample educational content about mathematics, including algebra, calculus, and geometry concepts.',
      processedFiles: [
        { file_name: 'math_notes.pdf', file_type: 'pdf', chunk_count: 5 }
      ],
      newChunks: [
        { text: 'Sample text chunk about quadratic equations and their applications in real-world problems.' }
      ]
    };
    
    const testMessage = 'Can you help me understand the main concepts in my math notes?';
    
    console.log('📝 Test Message:', testMessage);
    console.log('👤 Test Context:', JSON.stringify(testUserContext, null, 2));
    console.log('\n🔄 Generating response...\n');
    
    const response = await generatePersonalizedResponse(testUserContext, testMessage);
    
    console.log('✅ Response Generated Successfully!');
    console.log('📄 Response:');
    console.log('─'.repeat(50));
    console.log(response);
    console.log('─'.repeat(50));
    
    // Test 4: Test file analysis
    console.log('\n🔄 Testing File Content Analysis...\n');
    
    const testFileData = {
      file_name: 'sample_math.txt',
      file_type: 'txt',
      content: 'Quadratic equations are polynomial equations of degree 2. They have the general form ax² + bx + c = 0, where a, b, and c are constants and a ≠ 0. The solutions can be found using the quadratic formula: x = (-b ± √(b² - 4ac)) / (2a).'
    };
    
    const testQuestion = 'What is a quadratic equation and how do you solve it?';
    
    console.log('📁 Test File:', testFileData.file_name);
    console.log('❓ Question:', testQuestion);
    console.log('\n🔄 Analyzing file content...\n');
    
    const analysisResponse = await analyzeFileContent(testFileData, testQuestion, testUserContext);
    
    console.log('✅ File Analysis Completed!');
    console.log('📄 Analysis:');
    console.log('─'.repeat(50));
    console.log(analysisResponse);
    console.log('─'.repeat(50));
    
    // Test 5: Test fallback response
    console.log('\n🔄 Testing Fallback Response...\n');
    
    const fallbackResponse = await generatePersonalizedResponse(
      { role: 'teacher', name: 'Test Teacher' },
      'Hello, how are you?'
    );
    
    console.log('✅ Fallback Response Generated:');
    console.log('─'.repeat(50));
    console.log(fallbackResponse);
    console.log('─'.repeat(50));
    
    // Test 6: Test with chat history
    console.log('\n🔄 Testing with Chat History...\n');
    
    const chatHistory = [
      { role: 'user', content: 'I need help with math' },
      { role: 'assistant', content: 'I\'d be happy to help you with math! What specific topic are you working on?' },
      { role: 'user', content: 'I\'m studying algebra' }
    ];
    
    const historyResponse = await generatePersonalizedResponse(
      testUserContext,
      'Can you give me some practice problems?',
      chatHistory
    );
    
    console.log('✅ Chat History Response Generated:');
    console.log('─'.repeat(50));
    console.log(historyResponse);
    console.log('─'.repeat(50));
    
    console.log('\n🎉 All tests completed successfully!');
    console.log('🚀 Your OpenAI integration is working correctly.');
    
  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    console.error('Stack trace:', error.stack);
    
    if (error.message.includes('invalid_api_key')) {
      console.log('\n💡 Solution: Check your OPENAI_API_KEY in .env file');
    } else if (error.message.includes('quota')) {
      console.log('\n💡 Solution: Check your OpenAI account billing and usage');
    } else if (error.message.includes('rate_limit')) {
      console.log('\n💡 Solution: You may have hit rate limits, try again later');
    }
  }
}

// Run the test
if (require.main === module) {
  testOpenAIIntegration()
    .then(() => {
      console.log('\n✨ Test script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Test script failed:', error);
      process.exit(1);
    });
}

module.exports = { testOpenAIIntegration }; 
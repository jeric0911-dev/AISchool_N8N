require('dotenv').config();
const axios = require('axios');

console.log('🔍 Checking N8N Workflow Status');
console.log('===============================\n');

async function checkN8NWorkflow() {
  try {
    // 1. Check if N8N is running
    console.log('1. Checking if N8N is running...');
    try {
      const n8nStatus = await axios.get('http://localhost:5678', { timeout: 5000 });
      console.log('✅ N8N is running on http://localhost:5678');
    } catch (error) {
      console.log('❌ N8N is not running or not accessible');
      console.log('   Please start N8N with: n8n start');
      return;
    }

    // 2. Test the webhook endpoint
    console.log('\n2. Testing webhook endpoint...');
    const webhookData = {
      message: "Test message for workflow check",
      user_id: 1,
      session_id: "test-session-123",
      message_id: "test-message-456"
    };

    console.log('Sending test data to webhook:');
    console.log(JSON.stringify(webhookData, null, 2));

    const webhookResponse = await axios.post('http://localhost:5678/webhook/chat', webhookData, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000
    });

    console.log('✅ Webhook responded with status:', webhookResponse.status);
    console.log('Response data:', JSON.stringify(webhookResponse.data, null, 2));

    // 3. Analyze the response
    console.log('\n3. Analyzing webhook response...');

    if (!webhookResponse.data || Object.keys(webhookResponse.data).length === 0) {
      console.log('❌ PROBLEM: Webhook returned empty response');
      console.log('   This indicates the workflow is not processing correctly.');
      console.log('\n🔧 Possible issues:');
      console.log('   - Workflow is not activated');
      console.log('   - Missing credentials (Supabase, Google Drive)');
      console.log('   - Workflow has errors');
      console.log('   - Nodes are not properly connected');
    } else {
      console.log('✅ Webhook is returning data - workflow appears to be working');

      // Check for expected response structure
      const expectedFields = ['success', 'message', 'workflow_id', 'user_id', 'session_id'];
      const missingFields = expectedFields.filter(field => !webhookResponse.data.hasOwnProperty(field));

      if (missingFields.length > 0) {
        console.log('⚠️  WARNING: Response missing expected fields:', missingFields);
      } else {
        console.log('✅ Response has all expected fields');
      }
    }

    // 4. Test with different data to see if workflow handles errors
    console.log('\n4. Testing webhook with invalid data...');
    const invalidData = {
      message: "Test with missing fields"
      // Missing user_id, session_id, message_id
    };

    try {
      const invalidResponse = await axios.post('http://localhost:5678/webhook/chat', invalidData, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000
      });

      console.log('Response to invalid data:', JSON.stringify(invalidResponse.data, null, 2));

      if (invalidResponse.data.error) {
        console.log('✅ Workflow properly handles invalid data');
      } else {
        console.log('⚠️  Workflow should validate input data');
      }
    } catch (error) {
      console.log('✅ Workflow properly rejects invalid data');
    }

    // 5. Check workflow execution in N8N interface
    console.log('\n5. Manual verification steps:');
    console.log('   📋 Open N8N interface: http://localhost:5678');
    console.log('   📋 Check workflow activation status');
    console.log('   📋 Verify all credentials are configured');
    console.log('   📋 Check execution logs for errors');
    console.log('   📋 Test each node individually');

    // 6. Summary
    console.log('\n📊 Workflow Status Summary:');
    if (!webhookResponse.data || Object.keys(webhookResponse.data).length === 0) {
      console.log('❌ WORKFLOW NOT WORKING - Empty response indicates issues');
      console.log('   Action required: Check N8N interface and fix workflow');
    } else {
      console.log('✅ WORKFLOW APPEARS TO BE WORKING');
      console.log('   Next: Test with real user data');
    }

  } catch (error) {
    console.log('\n❌ Error checking N8N workflow:');
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Response:', error.response.data);
    } else {
      console.log('Error:', error.message);
    }

    console.log('\n🔍 Troubleshooting:');
    console.log('1. Make sure N8N is running: n8n start');
    console.log('2. Check if workflow is activated in N8N interface');
    console.log('3. Verify all credentials are configured');
    console.log('4. Check N8N logs for errors');
  }
}

checkN8NWorkflow();


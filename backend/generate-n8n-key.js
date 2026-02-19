const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

console.log('🔑 N8N API Key Generator\n');
console.log('='.repeat(50));

// Generate a secure random API key
const apiKey = crypto.randomBytes(32).toString('hex');

console.log('✅ Generated API Key:');
console.log('-'.repeat(30));
console.log(apiKey);

// Check if .env exists
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  console.log('\n📝 Adding to existing .env file...');

  // Read existing .env
  let envContent = fs.readFileSync(envPath, 'utf8');

  // Check if N8N_API_KEY already exists
  if (envContent.includes('N8N_API_KEY=')) {
    // Replace existing key
    envContent = envContent.replace(/N8N_API_KEY=.*\n/, `N8N_API_KEY=${apiKey}\n`);
  } else {
    // Add new key
    envContent += `\n# N8N Configuration\nN8N_API_KEY=${apiKey}\n`;
  }

  // Write back to .env
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Updated .env file');
} else {
  console.log('\n📝 Creating new .env file...');
  fs.writeFileSync(envPath, `# N8N Configuration\nN8N_API_KEY=${apiKey}\n`);
  console.log('✅ Created .env file');
}

console.log('\n🔐 Next Steps:');
console.log('1. Add this API key to your N8N instance settings');
console.log('2. Use this key in your workflow HTTP requests');
console.log('3. Restart your backend server');

console.log('\n💡 To configure N8N with this key:');
console.log('1. Open N8N interface (http://localhost:5678)');
console.log('2. Go to Settings → API');
console.log('3. Enable "API Authentication"');
console.log('4. Paste the API key');
console.log('5. Save changes');

console.log('\n✨ API Key generation complete!');

# Gemini API Setup Guide

## 🚨 Current Issues
- Quota exceeded for gemini-1.5-pro
- Location not supported for gemini-1.5-flash
- Model deprecated for gemini-pro

## 🔧 Quick Fixes

### Option 1: Enable Billing (Recommended)

1. **Go to Google Cloud Console**
   ```
   https://console.cloud.google.com/
   ```

2. **Select your project**
   - Make sure you're in the correct project

3. **Enable Billing**
   - Go to "Billing" in the left menu
   - Click "Link a billing account"
   - Add payment method
   - Set up billing account

4. **Increase Quotas**
   - Go to "APIs & Services" > "Quotas"
   - Find "Generate Content Requests Per Day"
   - Click "Edit Quotas"
   - Request higher limits

### Option 2: Use Different Models

Update your `backend/config/google.js`:

```javascript
// Try these models in order
const modelNames = [
  'gemini-2.0-flash-exp',  // Newer, more available
  'gemini-2.0-flash',      // Alternative
  'gemini-1.5-flash',      // Current
  'gemini-1.5-pro'         // Fallback
];
```

### Option 3: VPN for Location Issues

If you're in a region where Gemini is not available:

1. **Use a VPN service**
   - Connect to a supported region (US, Europe)
   - Test the API again

2. **Alternative: Use different API endpoint**
   ```javascript
   // Add to your .env file
   GEMINI_API_ENDPOINT=https://generativelanguage.googleapis.com/v1
   ```

## 🧪 Test Your Setup

1. **Run diagnostic script:**
   ```bash
   cd backend
   node diagnose-ai.js
   ```

2. **Expected output:**
   ```
   ✅ gemini-2.0-flash is working!
   🤖 Response: AI is working correctly!
   ```

3. **If still failing, try:**
   ```bash
   node test-gemini.js
   ```

## 📋 Environment Variables

Make sure your `.env` file has:

```env
GEMINI_API_KEY=your_actual_api_key_here
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=your_redirect_uri
```

## 🔄 Alternative Solutions

### Use OpenAI Instead

1. **Get OpenAI API key:**
   ```
   https://platform.openai.com/api-keys
   ```

2. **Install OpenAI package:**
   ```bash
   npm install openai
   ```

3. **Create backend/config/openai.js:**
   ```javascript
   const OpenAI = require('openai');
   const openai = new OpenAI({
     apiKey: process.env.OPENAI_API_KEY
   });
   
   const generateResponse = async (message) => {
     const completion = await openai.chat.completions.create({
       model: "gpt-3.5-turbo",
       messages: [{ role: "user", content: message }],
     });
     return completion.choices[0].message.content;
   };
   
   module.exports = { generateResponse };
   ```

### Use Local AI (Ollama)

1. **Install Ollama:**
   ```bash
   # Download from https://ollama.ai/
   ```

2. **Install model:**
   ```bash
   ollama pull llama2
   ```

3. **Create backend/config/ollama.js:**
   ```javascript
   const ollama = require('ollama');
   
   const generateResponse = async (message) => {
     const response = await ollama.chat({
       model: 'llama2',
       messages: [{ role: 'user', content: message }]
     });
     return response.message.content;
   };
   
   module.exports = { generateResponse };
   ```

## ✅ Success Indicators

After fixing the API issues, you should see:

- ✅ No more "Hello" repetitive responses
- ✅ Contextual AI responses
- ✅ Proper error handling
- ✅ Working chat functionality

## 🆘 Still Having Issues?

1. **Check logs:**
   ```bash
   tail -f backend/logs/app.log
   ```

2. **Test API directly:**
   ```bash
   curl -X POST "https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent" \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_API_KEY" \
     -d '{"contents":[{"parts":[{"text":"Hello"}]}]}'
   ```

3. **Contact support:**
   - Google AI Studio: https://makersuite.google.com/
   - Google Cloud Support: https://cloud.google.com/support

---

**Note**: The fallback system is now active and providing helpful responses even without the AI API. Users can still use file upload, analysis, and get guidance for their educational needs.

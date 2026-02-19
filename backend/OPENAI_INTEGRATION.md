# OpenAI Integration Guide

## Overview

This project integrates OpenAI's GPT models with your n8n workflow to provide intelligent, context-aware responses based on user files and chat history. The integration automatically processes uploaded files, extracts relevant content, and uses OpenAI to generate personalized educational responses.

## 🚀 Quick Start

### 1. Get OpenAI API Key

1. Go to [OpenAI Platform](https://platform.openai.com/)
2. Sign in with your account
3. Go to API Keys section
4. Create a new API key
5. Copy the API key

### 2. Configure Environment

Create a `.env` file in the backend folder:

```bash
# Copy from env.example
cp env.example .env

# Edit the file and add your API key
OPENAI_API_KEY=your_actual_api_key_here
```

### 3. Test the Integration

Run the quick test to verify everything works:

```bash
cd backend
node quick-test.js
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `OPENAI_API_KEY` | Your OpenAI API key | ✅ | - |
| `OPENAI_MODEL` | Model to use | ❌ | gpt-3.5-turbo |
| `OPENAI_MAX_TOKENS` | Maximum tokens in response | ❌ | 2048 |
| `OPENAI_TEMPERATURE` | AI creativity level (0.0-2.0) | ❌ | 0.7 |

### Available Models

The system supports these OpenAI models:

1. **gpt-3.5-turbo** - Fast, efficient, cost-effective (default)
2. **gpt-4** - More capable, better reasoning
3. **gpt-4-turbo-preview** - Latest GPT-4 model

## 🧪 Testing

### Quick Test
```bash
node quick-test.js
```

### Full Diagnostic
```bash
node diagnose-openai.js
```

### Comprehensive Test
```bash
node test-openai.js
```

## 🔄 How It Works

### 1. User Uploads Files
- Files are uploaded to Google Drive
- n8n workflow processes the files
- Content is chunked and stored

### 2. User Sends Message
- Chat message triggers n8n workflow
- Files are processed and analyzed
- Content chunks are extracted

### 3. OpenAI Processing
- User context is prepared (role, history, files)
- Relevant content chunks are selected
- OpenAI generates personalized response
- Response is stored and returned to user

### 4. Context-Aware Responses
The AI considers:
- User role (student, teacher, admin)
- Previous chat history
- Uploaded file content
- Current session context
- Educational material relevance

## 📁 File Structure

```
backend/
├── config/
│   └── google.js          # OpenAI configuration (legacy filename)
├── test-openai.js         # Comprehensive test suite
├── diagnose-openai.js     # Quick diagnostic tool
├── quick-test.js          # Simple integration test
└── OPENAI_INTEGRATION.md  # This guide
```

## 🛠️ Troubleshooting

### Common Issues

#### 1. API Key Invalid
```
❌ OPENAI_API_KEY: Invalid
```
**Solution**: Check your API key in the `.env` file

#### 2. Quota Exceeded
```
❌ You exceeded your current quota
```
**Solution**: Check your OpenAI account billing and usage

#### 3. Rate Limit
```
❌ Rate limit exceeded
```
**Solution**: Wait a moment and try again, or upgrade your plan

#### 4. Model Not Available
```
❌ Model not found
```
**Solution**: Check if the model is available in your account

### Debug Mode

Enable detailed logging by setting:
```bash
NODE_ENV=development
```

## 📊 Monitoring

### Check API Status
```bash
node diagnose-openai.js
```

### Monitor Responses
Check the logs for:
- Model selection
- Response generation time
- Token usage
- Error patterns

### Performance Metrics
- Response time per model
- Success rate per model
- Token usage
- Error frequency

## 🔒 Security

### API Key Protection
- Never commit API keys to version control
- Use environment variables
- Rotate keys regularly
- Monitor usage patterns

### Content Safety
The integration includes OpenAI's built-in safety features:
- Content filtering
- Harmful content detection
- Usage monitoring
- Rate limiting

## 📚 Advanced Usage

### Custom Prompts
Modify `buildSystemPrompt()` in `config/google.js` to customize:
- System instructions
- Context formatting
- Response style
- Educational focus

### Model Selection
Override default model:
```bash
OPENAI_MODEL=gpt-4
```

### Response Configuration
Adjust AI behavior:
```bash
OPENAI_TEMPERATURE=0.5    # More focused
OPENAI_MAX_TOKENS=4096    # Longer responses
```

## 🔗 Integration with n8n

### Workflow Nodes
The n8n workflow automatically:
1. Processes uploaded files
2. Extracts content chunks
3. Triggers OpenAI analysis
4. Returns intelligent responses

### Webhook Endpoints
- `/api/chat/process` - Receives n8n results
- `/api/chat/message` - Sends user messages
- Automatic OpenAI processing

## 📈 Performance Optimization

### Best Practices
1. Use appropriate model for task
2. Limit context length for faster responses
3. Cache frequently used responses
4. Monitor API usage and costs

### Scaling
- Implement response caching
- Use async processing for long operations
- Monitor rate limits
- Implement fallback strategies

### Cost Optimization
- Use gpt-3.5-turbo for simple tasks
- Limit max_tokens appropriately
- Monitor token usage
- Use streaming for long responses

## 🆘 Support

### Documentation
- [OpenAI Platform](https://platform.openai.com/)
- [OpenAI API Docs](https://platform.openai.com/docs)
- [OpenAI Pricing](https://openai.com/pricing)

### Common Solutions
1. **Check Billing**: Ensure your account has credits
2. **Verify API Key**: Make sure the key is correct and active
3. **Monitor Usage**: Check your current usage and limits
4. **Model Access**: Verify which models are available

### Error Codes
- `invalid_api_key`: Check your API key
- `quota_exceeded`: Add billing or wait for reset
- `rate_limit_exceeded`: Reduce request frequency
- `model_not_found`: Use a different model

## 💰 Cost Management

### Token Usage
- Monitor your token consumption
- Set appropriate max_tokens limits
- Use streaming for long responses
- Implement caching strategies

### Billing
- Set up spending limits
- Monitor usage alerts
- Optimize prompt length
- Use appropriate models for tasks

---

**Need Help?** Check the troubleshooting section above or run the diagnostic tools to identify issues. 
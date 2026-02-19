# N8N Workflows for AI School Agent System

This directory contains N8N workflow configurations for automating data processing in the AI School Agent System.

## Workflows Overview

### 1. File Processing Workflow (`file-processing-workflow.json`)

**Purpose**: Automatically processes uploaded files from Google Drive and converts them into training data chunks.

**Trigger**: Webhook from backend when a user uploads a file

**Process Flow**:
1. Receives webhook with file information
2. Downloads file from Google Drive
3. Extracts text content based on file type (PDF, DOCX, XLSX, CSV, TXT)
4. Chunks the content into smaller pieces for AI training
5. Stores chunked data in Supabase training_data table
6. Updates file processing status
7. Notifies backend of completion

**Required Credentials**:
- Google Drive Service Account
- Supabase Service Key

### 2. Data Sync Workflow (`data-sync-workflow.json`)

**Purpose**: Synchronizes data between Google Drive and the database, processing new files automatically.

**Trigger**: Manual webhook trigger or scheduled execution

**Process Flow**:
1. Checks for unprocessed files in database
2. Processes existing unprocessed files
3. Scans user's Google Drive folder for new files
4. Adds new files to database
5. Triggers processing for new files
6. Logs sync execution results

**Required Credentials**:
- Google Drive Service Account
- Supabase Service Key

## Setup Instructions

### 1. Import Workflows

1. Open your N8N instance
2. Go to Workflows → Import
3. Upload each JSON file from this directory
4. Activate the workflows

### 2. Configure Credentials

#### Google Drive Service Account
1. Create a service account in Google Cloud Console
2. Enable Google Drive API
3. Download the service account JSON key
4. In N8N: Credentials → Add → Google Service Account
5. Upload the JSON key file
6. Name it: `google-drive-service-account`

#### Supabase Service Key
1. In your Supabase project dashboard
2. Go to Settings → API
3. Copy the `service_role` key (not anon key)
4. In N8N: Credentials → Add → Supabase
5. Enter your Supabase URL and service key
6. Name it: `supabase-service-key`

### 3. Environment Variables

Set these environment variables in your N8N instance:

```env
BACKEND_WEBHOOK_URL=http://your-backend-url
N8N_API_KEY=your-n8n-api-key-for-authentication
N8N_WEBHOOK_URL=http://your-n8n-instance-url
```

### 4. Update Backend Configuration

In your backend `.env` file, set:

```env
N8N_WEBHOOK_URL=http://your-n8n-instance-url/webhook
N8N_API_KEY=your-n8n-api-key-for-authentication
```

## Webhook Endpoints

### File Processing Webhook
- **URL**: `http://your-n8n-instance/webhook/process-file`
- **Method**: POST
- **Payload**:
```json
{
  "action": "process_file",
  "user_id": "uuid",
  "file_id": "uuid",
  "google_drive_file_id": "string",
  "file_name": "string",
  "file_type": "pdf|docx|xlsx|csv|txt",
  "mime_type": "string"
}
```

### Data Sync Webhook
- **URL**: `http://your-n8n-instance/webhook/sync-user-data`
- **Method**: POST
- **Payload**:
```json
{
  "action": "sync_user_data",
  "user_id": "uuid",
  "sync_type": "manual|automatic",
  "requested_by": "string"
}
```

## File Processing Details

### Supported File Types

1. **PDF Files**
   - Uses PDF parsing library (to be implemented)
   - Extracts text content and metadata

2. **DOCX Files**
   - Uses mammoth library (to be implemented)
   - Extracts formatted text content

3. **XLSX Files**
   - Uses xlsx library (to be implemented)
   - Processes multiple sheets and cells

4. **CSV Files**
   - Direct text processing
   - Handles various delimiters

5. **TXT Files**
   - Direct text processing
   - UTF-8 encoding support

### Text Chunking Strategy

- **Chunk Size**: 1000 characters per chunk
- **Overlap**: 100 characters between chunks
- **Minimum Chunk Size**: 50 characters
- **Metadata**: Includes source file, position, and user context

## Monitoring and Logging

### Workflow Execution Logs

All workflow executions are logged in the `workflow_executions` table with:
- Execution ID and status
- Input and output data
- Error messages (if any)
- Execution timestamps

### Error Handling

- Failed file processing is logged with error details
- Backend is notified of both success and failure
- Workflows include retry logic for transient failures
- Manual intervention points for critical errors

## Customization

### Adding New File Types

1. Update the file type detection logic in "Process File Content" node
2. Add processing logic for the new file type
3. Update backend validation to accept the new type
4. Test with sample files

### Modifying Chunking Strategy

1. Edit the chunking parameters in "Process File Content" node:
   - `chunkSize`: Characters per chunk
   - `overlap`: Character overlap between chunks
   - `minChunkSize`: Minimum meaningful chunk size

2. Update metadata fields as needed

### Performance Optimization

1. **Batch Processing**: Adjust batch sizes in split nodes
2. **Parallel Processing**: Add parallel branches for different file types
3. **Caching**: Implement caching for frequently accessed Drive files
4. **Rate Limiting**: Add delays between API calls to respect limits

## Security Considerations

### Data Protection
- Service account has minimal required permissions
- All data processing happens in secure environment
- User data is isolated by user_id
- Temporary files are cleaned up after processing

### API Security
- Webhook endpoints use API key authentication
- HTTPS required for all external communications
- Input validation on all webhook payloads
- Error messages don't expose sensitive data

## Troubleshooting

### Common Issues

1. **File Download Fails**
   - Check Google Drive permissions
   - Verify service account has access to file
   - Check if file still exists in Drive

2. **Text Extraction Fails**
   - Verify file type is supported
   - Check file corruption or password protection
   - Review error logs for specific issues

3. **Database Insert Fails**
   - Check Supabase connection
   - Verify table schema matches
   - Check for data type mismatches

### Debug Mode

Enable debug mode by:
1. Adding console.log statements in code nodes
2. Checking execution logs in N8N interface
3. Monitoring database logs for SQL errors
4. Testing individual nodes with sample data

## Maintenance

### Regular Tasks

1. **Monitor Storage Usage**
   - Check Google Drive quota
   - Monitor Supabase storage limits
   - Clean up old training data if needed

2. **Performance Monitoring**
   - Review execution times
   - Check error rates
   - Monitor resource usage

3. **Updates**
   - Keep N8N instance updated
   - Update node versions as needed
   - Review and update file processing libraries

### Backup and Recovery

1. **Workflow Backup**
   - Export workflows regularly
   - Version control in git repository
   - Document configuration changes

2. **Data Backup**
   - Supabase automated backups
   - Google Drive has built-in redundancy
   - Test recovery procedures regularly
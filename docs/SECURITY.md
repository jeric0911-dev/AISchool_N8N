# Security Documentation - AI School Agent System

## Overview

The AI School Agent System implements comprehensive security measures to protect sensitive educational data and ensure proper access controls across different user roles.

## Security Architecture

### 1. Authentication & Authorization

#### JWT-Based Authentication
- **Token Generation**: Secure JWT tokens with configurable expiration
- **Token Storage**: Client-side storage with automatic cleanup
- **Token Validation**: Server-side validation on every request
- **Token Refresh**: Automatic token verification and renewal

#### Role-Based Access Control (RBAC)
- **User Roles**: administrator, staff, teacher, student, parent, potential_parent
- **Permission Matrix**: Granular permissions based on user roles
- **Middleware Protection**: Route-level access control

```javascript
// Role Permission Matrix
const PERMISSIONS = {
  administrator: ['*'], // Full access
  staff: ['users:read', 'users:update', 'reports:read'],
  teacher: ['students:read', 'students:update', 'classes:manage'],
  student: ['profile:read', 'profile:update', 'grades:read'],
  parent: ['children:read', 'meetings:schedule'],
  potential_parent: ['info:read', 'enrollment:submit']
};
```

### 2. Data Protection

#### Database Security (Supabase)
- **Row Level Security (RLS)**: Database-level access control
- **Service vs User Keys**: Separate keys for different access levels
- **Data Encryption**: Automatic encryption at rest
- **Connection Security**: SSL/TLS encrypted connections

#### RLS Policies Examples
```sql
-- Users can only access their own data
CREATE POLICY "Users access own data" ON user_files
  FOR ALL USING (user_id = auth.uid()::uuid);

-- Teachers can access their students' data
CREATE POLICY "Teachers access students" ON users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_relationships ur
      WHERE ur.child_user_id = users.id
      AND ur.parent_user_id = auth.uid()::uuid
      AND ur.relationship_type = 'teacher-student'
    )
  );
```

### 3. API Security

#### Input Validation
- **Express Validator**: Server-side input sanitization
- **Type Checking**: Strict data type validation
- **Length Limits**: Maximum input length restrictions
- **XSS Prevention**: HTML entity encoding

#### Rate Limiting
- **Request Throttling**: 100 requests per 15 minutes per IP
- **User-based Limits**: Additional limits per authenticated user
- **Endpoint-specific Limits**: Higher limits for read operations

#### CORS Configuration
```javascript
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://yourdomain.com'] 
    : ['http://localhost:3000'],
  credentials: true
}));
```

### 4. File Upload Security

#### File Type Validation
- **Whitelist Approach**: Only allowed file types (PDF, DOCX, XLSX, CSV, TXT)
- **MIME Type Checking**: Server-side MIME type validation
- **File Size Limits**: 10MB maximum file size
- **Extension Validation**: Double validation of file extensions

#### Google Drive Security
- **Service Account**: Dedicated service account with minimal permissions
- **Folder Isolation**: Each user has a separate Drive folder
- **Access Control**: Folder-level permission management

### 5. Frontend Security

#### Client-Side Protection
- **CSP Headers**: Content Security Policy implementation
- **XSS Prevention**: Output encoding and sanitization
- **Input Validation**: Client-side validation (server-side verified)
- **Secure Storage**: Sensitive data handling in localStorage

#### CSP Configuration
```javascript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
    }
  }
}));
```

## Data Privacy & Compliance

### 1. Data Isolation

#### User Data Segregation
- **Database Level**: RLS policies ensure data isolation
- **Application Level**: Multi-layer validation
- **Storage Level**: Separate Google Drive folders per user
- **Processing Level**: User context in all operations

#### Relationship-Based Access
```sql
-- Parent-Child Relationships
SELECT * FROM students s
WHERE EXISTS (
  SELECT 1 FROM user_relationships ur
  WHERE ur.child_user_id = s.id
  AND ur.parent_user_id = current_user_id
  AND ur.relationship_type = 'parent-child'
);
```

### 2. Data Retention

#### Automatic Cleanup
- **Session Data**: Automatic cleanup on logout
- **Temporary Files**: Immediate cleanup after processing
- **Old Logs**: Automated log rotation and archival
- **Inactive Accounts**: Configurable data retention policies

#### GDPR Compliance
- **Data Portability**: Export user data functionality
- **Right to Deletion**: Complete data removal capabilities
- **Consent Management**: Explicit consent tracking
- **Privacy by Design**: Default privacy settings

## Security Monitoring

### 1. Audit Logging

#### System Logs Table
```sql
CREATE TABLE system_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50),
  resource_id UUID,
  details JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### Logged Events
- **Authentication**: Login, logout, failed attempts
- **Data Access**: File uploads, downloads, processing
- **Administrative**: User creation, role changes
- **System**: Errors, performance issues

### 2. Real-time Monitoring

#### Security Events
- **Failed Login Attempts**: Automatic detection and alerts
- **Unusual Access Patterns**: Behavioral analysis
- **Data Breach Attempts**: Unauthorized access detection
- **System Anomalies**: Performance and error monitoring

#### Alert Thresholds
```javascript
const SECURITY_THRESHOLDS = {
  FAILED_LOGINS: 5, // per user per hour
  DATA_ACCESS_RATE: 100, // requests per minute
  FILE_UPLOAD_SIZE: 10 * 1024 * 1024, // 10MB
  SESSION_DURATION: 24 * 60 * 60 * 1000 // 24 hours
};
```

## Incident Response

### 1. Security Incident Types

#### Data Breach
1. **Immediate**: Isolate affected systems
2. **Assessment**: Determine scope and impact
3. **Notification**: Alert users and authorities
4. **Recovery**: Restore secure operations

#### Unauthorized Access
1. **Account Lockdown**: Disable compromised accounts
2. **Session Termination**: Force logout all sessions
3. **Access Review**: Audit all recent activities
4. **Password Reset**: Force password changes

### 2. Recovery Procedures

#### System Recovery
```bash
# Emergency lockdown script
./scripts/emergency-lockdown.sh

# Database backup
./scripts/backup-database.sh

# System restore
./scripts/restore-from-backup.sh
```

## Security Best Practices

### 1. Development Security

#### Secure Coding
- **Input Validation**: Always validate and sanitize inputs
- **Output Encoding**: Encode all outputs to prevent XSS
- **SQL Injection Prevention**: Use parameterized queries
- **Error Handling**: Don't expose sensitive information

#### Code Review Process
1. **Security Review**: Every pull request reviewed for security
2. **Automated Scanning**: SAST tools integration
3. **Dependency Scanning**: Regular vulnerability checks
4. **Penetration Testing**: Quarterly security assessments

### 2. Deployment Security

#### Production Environment
- **Environment Variables**: Secure configuration management
- **SSL/TLS**: HTTPS enforcement for all communications
- **Firewall Rules**: Restrictive network access
- **Regular Updates**: Automated security patches

#### Monitoring Setup
```yaml
# Security monitoring configuration
monitoring:
  failed_logins:
    threshold: 5
    window: 3600 # 1 hour
    action: account_lock
  
  data_access:
    threshold: 1000
    window: 3600
    action: rate_limit
  
  file_uploads:
    max_size: 10485760 # 10MB
    allowed_types: ['pdf', 'docx', 'xlsx', 'csv', 'txt']
```

## Compliance & Standards

### 1. Educational Data Standards

#### FERPA Compliance
- **Student Privacy**: Strict control over educational records
- **Parental Rights**: Appropriate access for parents
- **Disclosure Limitations**: Minimal data sharing
- **Audit Requirements**: Complete access logging

#### COPPA Considerations
- **Age Verification**: Under-13 user protections
- **Parental Consent**: Required for young students
- **Data Minimization**: Collect only necessary data
- **Safe Harbor**: Appropriate privacy safeguards

### 2. Technical Standards

#### Security Frameworks
- **OWASP Top 10**: Regular assessment against common vulnerabilities
- **NIST Framework**: Cybersecurity framework compliance
- **ISO 27001**: Information security management
- **SOC 2**: Service organization controls

## Security Configuration

### 1. Environment Variables

```env
# Security Configuration
JWT_SECRET=your-256-bit-secret-key
JWT_EXPIRES_IN=24h
BCRYPT_SALT_ROUNDS=12
SESSION_SECRET=your-session-secret

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100

# File Upload Limits
MAX_FILE_SIZE=10485760  # 10MB
ALLOWED_FILE_TYPES=pdf,docx,xlsx,csv,txt

# Database Security
SUPABASE_RLS_ENABLED=true
DATABASE_SSL=require
```

### 2. Security Headers

```javascript
// Security headers configuration
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      connectSrc: ["'self'", "https:", "wss:"]
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));
```

## Security Testing

### 1. Automated Testing

#### Unit Tests
```javascript
describe('Authentication Security', () => {
  test('should reject invalid JWT tokens', async () => {
    const response = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', 'Bearer invalid-token');
    expect(response.status).toBe(401);
  });

  test('should enforce rate limiting', async () => {
    // Test rate limit enforcement
  });
});
```

#### Integration Tests
- **API Security**: Test all endpoints for proper authentication
- **File Upload**: Validate file type and size restrictions
- **Data Access**: Verify RLS policies work correctly
- **Role Permissions**: Test role-based access controls

### 2. Manual Testing

#### Penetration Testing Checklist
- [ ] SQL Injection attempts
- [ ] XSS vulnerability testing
- [ ] Authentication bypass attempts
- [ ] Authorization escalation tests
- [ ] File upload security tests
- [ ] Session management security
- [ ] API rate limiting verification

## Emergency Procedures

### 1. Security Breach Response

```bash
#!/bin/bash
# Emergency security lockdown script

echo "🚨 EMERGENCY SECURITY LOCKDOWN INITIATED"

# 1. Disable all user logins
echo "Disabling user logins..."
curl -X POST $API_URL/admin/lockdown -H "Authorization: Bearer $ADMIN_TOKEN"

# 2. Backup current database
echo "Creating emergency backup..."
./scripts/backup-database.sh emergency

# 3. Notify administrators
echo "Notifying administrators..."
./scripts/send-security-alert.sh "SECURITY BREACH DETECTED"

# 4. Enable monitoring mode
echo "Enabling enhanced monitoring..."
./scripts/enable-security-monitoring.sh

echo "✅ Emergency lockdown complete"
```

### 2. Recovery Checklist

1. **Assess Damage**
   - [ ] Identify compromised accounts
   - [ ] Determine data exposure scope
   - [ ] Analyze attack vectors

2. **Contain Threat**
   - [ ] Isolate affected systems
   - [ ] Revoke compromised credentials
   - [ ] Block malicious IP addresses

3. **Restore Operations**
   - [ ] Verify system integrity
   - [ ] Restore from clean backups
   - [ ] Update security measures

4. **Post-Incident**
   - [ ] Document incident details
   - [ ] Update security policies
   - [ ] Conduct lessons learned session

This security documentation should be reviewed quarterly and updated as the system evolves and new threats emerge.
# Deployment Guide - AI School Agent System

## Overview

This guide covers the complete deployment process for the AI School Agent System, including environment setup, configuration, and production deployment strategies.

## Prerequisites

### System Requirements

#### Minimum Requirements
- **CPU**: 2 cores
- **RAM**: 4GB
- **Storage**: 20GB SSD
- **Network**: Stable internet connection
- **OS**: Ubuntu 20.04+ / CentOS 8+ / Windows Server 2019+

#### Recommended Requirements
- **CPU**: 4+ cores
- **RAM**: 8GB+
- **Storage**: 50GB+ SSD
- **Network**: High-speed internet with low latency
- **OS**: Ubuntu 22.04 LTS

### Required Services

1. **Supabase Account** (Database & Authentication)
2. **Google Cloud Platform** (Drive API & Gemini AI)
3. **N8N Instance** (Workflow Automation)
4. **Domain & SSL Certificate** (Production)

## Environment Setup

### 1. Local Development

#### Clone Repository
```bash
git clone <repository-url>
cd ai-school-agent-system
```

#### Install Dependencies
```bash
# Install Node.js dependencies
npm install

# Install frontend dependencies
cd frontend && npm install && cd ..
```

#### Environment Configuration
```bash
cp .env.example .env
# Edit .env with your configuration
```

#### Database Setup
```bash
# Run migrations
npm run migrate up

# Seed development data
npm run seed run
```

#### Start Development Server
```bash
# Start both backend and frontend
npm run dev:both

# Or start separately
npm run dev:backend  # Backend on port 5000
npm run dev:frontend # Frontend on port 3000
```

### 2. Production Setup

#### Server Preparation
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 for process management
sudo npm install -g pm2

# Install Nginx for reverse proxy
sudo apt install nginx -y

# Install certbot for SSL
sudo apt install certbot python3-certbot-nginx -y
```

#### Application Deployment
```bash
# Clone repository
git clone <repository-url> /var/www/ai-school-agent
cd /var/www/ai-school-agent

# Install dependencies
npm install --production

# Build frontend
npm run build

# Set up environment
cp .env.example .env
# Configure production environment variables
```

## Configuration

### 1. Environment Variables

#### Production .env Configuration
```env
# Server Configuration
NODE_ENV=production
PORT=5000
HOST=0.0.0.0

# Database (Supabase)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Google APIs
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=https://yourdomain.com/auth/google/callback
GEMINI_API_KEY=your_gemini_api_key
GOOGLE_DRIVE_FOLDER_ID=your_main_drive_folder_id

# JWT Configuration
JWT_SECRET=your_256_bit_secret_key_here
JWT_EXPIRES_IN=24h

# N8N Configuration
N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook
N8N_API_KEY=your_n8n_api_key

# Security
BCRYPT_SALT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
LOG_FILE=/var/log/ai-school/app.log
```

### 2. PM2 Configuration

#### ecosystem.config.js
```javascript
module.exports = {
  apps: [{
    name: 'ai-school-agent',
    script: 'server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development'
    },
    env_production: {
  NODE_ENV: 'production',
  PORT: 5000
},
    error_file: '/var/log/ai-school/err.log',
    out_file: '/var/log/ai-school/out.log',
    log_file: '/var/log/ai-school/combined.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024'
  }]
};
```

### 3. Nginx Configuration

#### /etc/nginx/sites-available/ai-school-agent
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

    # Gzip Compression
    gzip on;
    gzip_comp_level 6;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    # Rate Limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;

    # Main application
location / {
    proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_redirect off;
    }

    # API rate limiting
location /api/ {
    limit_req zone=api burst=20 nodelay;
    proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Login endpoint rate limiting
location /api/auth/login {
    limit_req zone=login burst=3 nodelay;
    proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Static files caching
    location /static/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri $uri/ =404;
    }

    # File upload size limit
    client_max_body_size 10M;
}
```

## Database Setup

### 1. Supabase Configuration

#### Create Project
1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Create new project
3. Note your project URL and keys
4. Enable RLS on all tables

#### Database Migration
```sql
-- Run in Supabase SQL Editor
-- Copy contents from database/schemas/create_tables.sql
```

#### RLS Policies
```sql
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
-- Add other RLS policies from the schema file
```

### 2. Data Seeding

#### Production Data Setup
```bash
# Create admin user
npm run seed test-data

# Or manually in Supabase SQL Editor
INSERT INTO users (email, username, password_hash, first_name, last_name, role, is_active, is_verified)
VALUES ('admin@yourdomain.com', 'admin', '$2a$12$...', 'System', 'Administrator', 'administrator', true, true);
```

## Google Cloud Setup

### 1. Enable APIs

```bash
# Install Google Cloud CLI
curl https://sdk.cloud.google.com | bash
exec -l $SHELL
gcloud init

# Enable required APIs
gcloud services enable drive.googleapis.com
gcloud services enable aiplatform.googleapis.com
```

### 2. Service Account Creation

```bash
# Create service account
gcloud iam service-accounts create ai-school-service \
    --description="AI School Agent Service Account" \
    --display-name="AI School Service"

# Get the email
SERVICE_ACCOUNT_EMAIL=$(gcloud iam service-accounts list \
    --filter="displayName:AI School Service" \
    --format="value(email)")

# Create and download key
gcloud iam service-accounts keys create ~/ai-school-service-key.json \
    --iam-account=$SERVICE_ACCOUNT_EMAIL

# Grant necessary permissions
gcloud projects add-iam-policy-binding PROJECT_ID \
    --member="serviceAccount:$SERVICE_ACCOUNT_EMAIL" \
    --role="roles/drive.file"
```

### 3. Google Drive Setup

1. Create main folder structure in Google Drive
2. Share folders with service account email
3. Note folder IDs for configuration

## N8N Setup

### 1. N8N Installation

#### Option A: Self-hosted
```bash
# Install N8N globally
npm install n8n -g

# Or using Docker
docker run -it --rm \
  --name n8n \
  -p 5678:5678 \
  -v ~/.n8n:/home/node/.n8n \
  n8nio/n8n
```

#### Option B: N8N Cloud
1. Sign up at [n8n.cloud](https://n8n.cloud)
2. Create new workspace
3. Note your instance URL

### 2. Workflow Import

1. Open N8N interface
2. Go to Workflows → Import
3. Upload files from `n8n-workflows/` directory
4. Configure credentials:
   - Google Drive Service Account
   - Supabase API Key

### 3. Webhook Configuration

Update workflow webhook URLs in your backend:
```env
N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook
N8N_API_KEY=your_secure_api_key
```

## SSL Certificate Setup

### 1. Let's Encrypt Certificate

```bash
# Request certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Test auto-renewal
sudo certbot renew --dry-run

# Set up auto-renewal cron job
echo "0 12 * * * /usr/bin/certbot renew --quiet" | sudo crontab -
```

### 2. Certificate Verification

```bash
# Check certificate status
sudo certbot certificates

# Test SSL configuration
curl -I https://yourdomain.com
```

## Deployment Process

### 1. Automated Deployment Script

#### deploy.sh
```bash
#!/bin/bash

set -e

echo "🚀 Starting AI School Agent deployment..."

# Configuration
REPO_URL="your-git-repo-url"
DEPLOY_DIR="/var/www/ai-school-agent"
BACKUP_DIR="/var/backups/ai-school-agent"
LOG_FILE="/var/log/ai-school/deploy.log"

# Create backup
echo "📦 Creating backup..."
sudo cp -r $DEPLOY_DIR $BACKUP_DIR/backup-$(date +%Y%m%d-%H%M%S)

# Pull latest code
echo "📥 Pulling latest code..."
cd $DEPLOY_DIR
git pull origin main

# Install dependencies
echo "📦 Installing dependencies..."
npm ci --production

# Build frontend
echo "🏗️ Building frontend..."
npm run build

# Run database migrations
echo "🗄️ Running migrations..."
npm run migrate up

# Restart application
echo "🔄 Restarting application..."
pm2 restart ai-school-agent

# Test deployment
echo "🧪 Testing deployment..."
sleep 5
curl -f http://localhost:3000/api/health || {
    echo "❌ Health check failed"
    echo "🔄 Rolling back..."
    pm2 restart ai-school-agent
    exit 1
}

echo "✅ Deployment completed successfully!"
```

### 2. CI/CD Pipeline (GitHub Actions)

#### .github/workflows/deploy.yml
```yaml
name: Deploy AI School Agent

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        
    - name: Install dependencies
      run: npm ci
      
    - name: Run tests
      run: npm test
      
    - name: Build application
      run: npm run build
      
    - name: Deploy to server
      uses: appleboy/ssh-action@v0.1.5
      with:
        host: ${{ secrets.HOST }}
        username: ${{ secrets.USERNAME }}
        key: ${{ secrets.SSH_KEY }}
        script: |
          cd /var/www/ai-school-agent
          git pull origin main
          npm ci --production
          npm run build
          pm2 restart ai-school-agent
```

## Monitoring & Maintenance

### 1. Log Management

#### Log Rotation Configuration
```bash
# /etc/logrotate.d/ai-school-agent
/var/log/ai-school/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0644 node node
    postrotate
        pm2 reloadLogs
    endscript
}
```

### 2. Health Monitoring

#### monitoring.sh
```bash
#!/bin/bash

# Health check script
HEALTH_URL="https://yourdomain.com/api/health"
LOG_FILE="/var/log/ai-school/health.log"

# Check application health
response=$(curl -s -o /dev/null -w "%{http_code}" $HEALTH_URL)

if [ $response != "200" ]; then
    echo "$(date): Health check failed - HTTP $response" >> $LOG_FILE
    # Send alert (email, Slack, etc.)
    pm2 restart ai-school-agent
else
    echo "$(date): Health check passed" >> $LOG_FILE
fi
```

### 3. Backup Strategy

#### backup.sh
```bash
#!/bin/bash

BACKUP_DIR="/var/backups/ai-school-agent"
DATE=$(date +%Y%m%d-%H%M%S)

# Create timestamped backup directory
mkdir -p $BACKUP_DIR/$DATE

# Backup application files
tar -czf $BACKUP_DIR/$DATE/app-$DATE.tar.gz -C /var/www ai-school-agent

# Backup database (via Supabase CLI or pg_dump if self-hosted)
# supabase db dump --db-url="$DATABASE_URL" > $BACKUP_DIR/$DATE/database-$DATE.sql

# Backup environment configuration
cp /var/www/ai-school-agent/.env $BACKUP_DIR/$DATE/

# Clean up old backups (keep last 7 days)
find $BACKUP_DIR -type d -mtime +7 -exec rm -rf {} \;

echo "Backup completed: $BACKUP_DIR/$DATE"
```

## Troubleshooting

### Common Issues

#### 1. Application Won't Start
```bash
# Check PM2 status
pm2 status

# Check logs
pm2 logs ai-school-agent

# Check environment variables
pm2 env 0
```

#### 2. Database Connection Issues
```bash
# Test Supabase connection
curl -H "apikey: YOUR_ANON_KEY" \
     -H "Authorization: Bearer YOUR_ANON_KEY" \
     "https://your-project.supabase.co/rest/v1/users?select=count"
```

#### 3. SSL Certificate Issues
```bash
# Check certificate status
sudo certbot certificates

# Renew certificate
sudo certbot renew

# Check Nginx configuration
sudo nginx -t
```

#### 4. High Memory Usage
```bash
# Monitor memory usage
pm2 monit

# Restart application if needed
pm2 restart ai-school-agent

# Check for memory leaks
node --inspect server.js
```

### Performance Optimization

#### 1. Database Optimization
- Enable connection pooling
- Optimize query performance
- Regular VACUUM and ANALYZE

#### 2. Application Optimization
- Enable gzip compression
- Implement caching strategies
- Optimize bundle sizes

#### 3. Server Optimization
- Tune Nginx configuration
- Optimize PM2 settings
- Monitor resource usage

## Security Checklist

- [ ] SSL certificate installed and working
- [ ] Security headers configured in Nginx
- [ ] Rate limiting enabled
- [ ] Environment variables secured
- [ ] Database RLS policies active
- [ ] File upload restrictions in place
- [ ] Log monitoring configured
- [ ] Backup strategy implemented
- [ ] Firewall rules configured
- [ ] Regular security updates scheduled

## Support & Maintenance

### Regular Tasks
1. **Weekly**: Check logs and performance metrics
2. **Monthly**: Update dependencies and security patches
3. **Quarterly**: Review security policies and access controls
4. **Annually**: Conduct security audit and penetration testing

### Emergency Contacts
- **System Administrator**: admin@yourdomain.com
- **Security Team**: security@yourdomain.com
- **Development Team**: dev@yourdomain.com

This deployment guide should be customized based on your specific infrastructure and requirements.
# AI School Agent System

A comprehensive AI-powered educational platform for Eyüboğlu Educational Institution, featuring role-based personalized responses and modern React frontend.

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Supabase account
- Google Cloud credentials
- Gemini API key

### Environment Setup

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd AISchoolAgency
   ```

2. **Configure environment variables:**
   ```bash
   # Copy backend environment template
   cp backend/env.example backend/.env
   
   # Edit backend/.env with your credentials
   ```

### Quick Start with React

#### Option 1: Automated Setup (Recommended)
**Windows:**
```bash
setup-react.bat
```

**Linux/Mac:**
```bash
chmod +x setup-react.sh
./setup-react.sh
```

#### Option 2: Manual Setup
1. **Install Backend Dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Install Frontend Dependencies:**
   ```bash
   cd frontend
   npm install
   ```

3. **Start Development Servers:**
   ```bash
   # Terminal 1 - Backend:
   cd backend
   npm run dev
   
   # Terminal 2 - Frontend:
   cd frontend
   npm run dev
   ```

4. **Access the Application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## 📁 Project Structure

```
AISchoolAgency/
├── backend/                    # Node.js Backend
│   ├── config/                # Configuration files
│   ├── middleware/            # Express middleware
│   ├── routes/                # API routes
│   ├── scripts/               # Database scripts
│   ├── utils/                 # Utility functions
│   ├── .env                   # Environment variables
│   ├── package.json           # Backend dependencies
│   └── server.js              # Main server file
│
├── frontend/                   # React Frontend
│   ├── public/                # Static assets
│   ├── src/                   # React source code
│   │   ├── components/        # React components
│   │   ├── contexts/          # React contexts
│   │   └── utils/             # Utility functions
│   ├── package.json           # Frontend dependencies
│   └── vite.config.js         # Vite configuration
│
├── database/                   # Database files
├── docs/                       # Documentation
├── logs/                       # Application logs
├── n8n-workflows/             # N8N automation workflows
├── template/                  # Original template files
├── setup-react.bat            # Windows setup script
├── setup-react.sh             # Linux/Mac setup script
└── README.md                  # This file
```

## 🛠️ Development

### Backend Development
```bash
cd backend
npm run dev          # Start development server
npm start            # Start production server
npm run migrate      # Run database migrations
npm run seed         # Seed database
```

### Frontend Development
```bash
cd frontend
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
```

## 🎨 Features

### Backend (Node.js + Express)
- **Authentication**: JWT-based auth with Supabase
- **Chat System**: Real-time messaging with Gemini AI
- **File Upload**: Google Drive integration
- **Security**: Helmet, rate limiting, CORS
- **Database**: Supabase PostgreSQL
- **Logging**: Winston logger

### Frontend (React + Vite)
- **Modern UI**: Gemini 2.0 Pro-like interface design
- **State Management**: React Context API
- **Routing**: React Router DOM
- **Styling**: Tailwind CSS
- **Build Tool**: Vite for fast development
- **Responsive**: Mobile-friendly design

## 🔧 Configuration

### Backend Environment Variables (.env)
```env
NODE_ENV=development
PORT=5000
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GOOGLE_APPLICATION_CREDENTIALS=path_to_credentials.json
GEMINI_API_KEY=your_gemini_api_key
JWT_SECRET=your_jwt_secret
```

### Frontend Configuration
The frontend uses Vite's proxy configuration to communicate with the backend API.

## 🚀 Deployment

### Development
- Backend runs on `http://localhost:5000`
- Frontend runs on `http://localhost:3000`
- Frontend proxies API calls to backend

### Production
- Backend serves the built React app from `frontend/dist`
- Single deployment with both frontend and backend
- SPA routing handled by Express

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/verify` - Verify token

### Chat Endpoints
- `GET /api/chat/sessions` - Get chat sessions
- `POST /api/chat/send` - Send message
- `GET /api/chat/sessions/:id/messages` - Get session messages
- `DELETE /api/chat/sessions/:id` - Delete session

### Health Check
- `GET /api/health` - API health status

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions, please contact the development team or create an issue in the repository.

# AI School Agent System - Project Structure

## Overview
This project has been reorganized into a clear separation between frontend (React) and backend (Node.js) with a monorepo structure.

## Project Structure

```
AISchoolAgency/
├── backend/                    # Node.js Backend
│   ├── config/                # Configuration files
│   ├── middleware/            # Express middleware
│   ├── routes/                # API routes
│   │   ├── auth.js           # Authentication routes
│   │   ├── chat.js           # Chat functionality routes
│   │   ├── data.js           # Data management routes
│   │   └── admin.js          # Admin routes
│   ├── scripts/              # Database scripts
│   │   ├── migrate.js        # Database migration
│   │   ├── seed.js           # Database seeding
│   │   └── seed-sample-users.js
│   ├── utils/                # Utility functions
│   ├── .env                  # Environment variables
│   ├── env.example           # Environment template
│   ├── package.json          # Backend dependencies
│   ├── package-lock.json     # Backend lock file
│   └── server.js             # Main server file
│
├── frontend/                  # React Frontend
│   ├── public/               # Static assets
│   │   ├── images/           # Application images
│   │   │   ├── eybrob1.png
│   │   │   └── eyuboglulogo1.png
│   │   └── favicon.ico       # Browser favicon
│   ├── src/                  # React source code
│   │   ├── components/       # React components
│   │   │   ├── ChatInterface.jsx
│   │   │   ├── ChatPage.jsx
│   │   │   ├── LoadingScreen.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── Message.jsx
│   │   │   ├── MessageInput.jsx
│   │   │   ├── MessageList.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── WelcomeMessage.jsx
│   │   ├── contexts/         # React contexts
│   │   │   ├── AuthContext.jsx
│   │   │   ├── ChatContext.jsx
│   │   │   └── FileUploadContext.jsx
│   │   ├── utils/            # Utility functions
│   │   │   └── helpers.js
│   │   ├── App.css           # App-specific styles
│   │   ├── App.jsx           # Main App component
│   │   ├── index.css         # Global styles
│   │   └── main.jsx          # React entry point
│   ├── index.html            # HTML template
│   ├── package.json          # Frontend dependencies
│   ├── vite.config.js        # Vite configuration
│   └── README.md             # Frontend documentation
│
├── database/                  # Database files
├── docs/                      # Documentation
├── logs/                      # Application logs
├── n8n-workflows/            # N8N automation workflows
├── template/                 # Original template files
├── .gitignore               # Git ignore rules
├── package.json             # Root package (coordination)
├── README.md                # Main project documentation
├── setup-react.bat          # Windows setup script
└── setup-react.sh           # Linux/Mac setup script
```

## Key Features

### Backend (Node.js + Express)
- **Authentication**: JWT-based auth with Supabase
- **Chat System**: Real-time messaging with Gemini AI
- **File Upload**: Google Drive integration
- **Security**: Helmet, rate limiting, CORS
- **Database**: Supabase PostgreSQL
- **Logging**: Winston logger

### Frontend (React + Vite)
- **Modern UI**: ChatGPT-like interface design
- **State Management**: React Context API
- **Routing**: React Router DOM
- **Styling**: Tailwind CSS
- **Build Tool**: Vite for fast development
- **Responsive**: Mobile-friendly design

## Development Commands

### Root Level (Coordination)
```bash
# Install all dependencies
npm run install:all

# Run both frontend and backend
npm run dev:both

# Run only backend
npm run dev:backend

# Run only frontend
npm run dev:react

# Build frontend for production
npm run build:react
```

### Backend Only
```bash
cd backend

# Install dependencies
npm install

# Run development server
npm run dev

# Run production server
npm start

# Database operations
npm run migrate
npm run seed
npm run seed:sample
```

### Frontend Only
```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Environment Setup

### Backend Environment (.env)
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

### Frontend Environment
The frontend uses Vite's proxy configuration to communicate with the backend API.

## Architecture Benefits

1. **Clear Separation**: Backend and frontend are completely separated
2. **Independent Development**: Each can be developed and deployed independently
3. **Scalability**: Easy to scale frontend and backend separately
4. **Maintainability**: Clear file organization and structure
5. **Modern Stack**: React 18, Vite, Node.js, Express
6. **ChatGPT-like UI**: Clean, modern chat interface

## Deployment

### Development
- Backend runs on `http://localhost:5000`
- Frontend runs on `http://localhost:3000`
- Frontend proxies API calls to backend

### Production
- Backend serves the built React app from `frontend/dist`
- Single deployment with both frontend and backend
- SPA routing handled by Express

## File Organization Benefits

1. **Backend Isolation**: All server-side code in one place
2. **Frontend Isolation**: All client-side code in one place
3. **Shared Coordination**: Root package.json for easy management
4. **Clear Dependencies**: Separate package.json files for each part
5. **Easy Setup**: Automated setup scripts for different platforms

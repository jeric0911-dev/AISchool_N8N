# Eyüboğlu AI Agent System - React Frontend

This is the React frontend for the Eyüboğlu AI Agent System. It has been converted from vanilla JavaScript to React while maintaining all the original functionality and UI.

## Features

- **React 18** with modern hooks and context API
- **React Router** for client-side routing
- **Context API** for state management
- **Axios** for API communication
- **Tailwind CSS** for styling
- **Vite** for fast development and building
- **Responsive design** for mobile and desktop
- **Real-time chat** with AI agent
- **File upload** functionality
- **Authentication** system
- **Session management**

## Project Structure

```
frontend/
├── src/
│   ├── components/          # React components
│   │   ├── LoadingScreen.jsx
│   │   ├── LoginPage.jsx
│   │   ├── ChatPage.jsx
│   │   ├── Sidebar.jsx
│   │   ├── ChatInterface.jsx
│   │   ├── MessageList.jsx
│   │   ├── Message.jsx
│   │   ├── MessageInput.jsx
│   │   ├── WelcomeMessage.jsx
│   │   └── UserProfile.jsx
│   ├── contexts/           # React contexts for state management
│   │   ├── AuthContext.jsx
│   │   ├── ChatContext.jsx
│   │   └── FileUploadContext.jsx
│   ├── App.jsx            # Main app component
│   ├── main.jsx           # React entry point
│   ├── index.css          # Global styles
│   └── App.css            # App-specific styles
├── index.html             # HTML template
├── package.json           # Dependencies and scripts
├── vite.config.js         # Vite configuration
└── README.md              # This file
```

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Development mode:**
   ```bash
   npm run dev
   ```
   This will start the development server on `http://localhost:3000`

3. **Build for production:**
   ```bash
   npm run build
   ```
   This creates a `dist` folder with optimized production files

4. **Preview production build:**
   ```bash
   npm run preview
   ```

## Development

The frontend is configured to proxy API requests to the backend server running on port 5000. Make sure the backend is running when developing.

### Key Features Maintained

- **Authentication Flow**: Login/logout with token management
- **Chat Interface**: Real-time messaging with AI agent
- **Session Management**: Multiple chat sessions with history
- **File Upload**: Document upload functionality
- **Responsive Design**: Works on mobile and desktop
- **Error Handling**: Comprehensive error states and messages
- **Loading States**: Proper loading indicators throughout the app

### State Management

The app uses React Context API for state management:

- **AuthContext**: Manages user authentication state
- **ChatContext**: Manages chat messages and sessions
- **FileUploadContext**: Manages file upload functionality

### API Integration

The frontend communicates with the backend through the following endpoints:

- `/api/auth/*` - Authentication endpoints
- `/api/chat/*` - Chat and messaging endpoints
- `/api/data/*` - Data and file upload endpoints
- `/api/admin/*` - Admin functionality endpoints

## Production Deployment

1. Build the frontend:
   ```bash
   npm run build
   ```

2. The backend will serve the built files from `frontend/dist/` when `NODE_ENV=production`

3. Set environment variables in the backend for production deployment

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Notes

- All original functionality has been preserved
- The UI design remains identical to the original
- Performance has been improved with React's virtual DOM
- Code is now more maintainable and modular
- TypeScript can be easily added in the future if needed

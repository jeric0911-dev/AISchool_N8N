#!/bin/bash

echo "🚀 AI School Agent System - Development Setup"
echo "=============================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Install backend dependencies
echo "📦 Installing backend dependencies..."
npm install

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend && npm install && cd ..

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from example..."
    if [ -f .env.example ]; then
        cp .env.example .env
        echo "✅ .env file created from .env.example"
        echo "⚠️  Please edit .env file with your actual configuration"
    else
        echo "❌ .env.example not found. Please create .env file manually"
        echo "Required variables:"
        echo "  - SUPABASE_URL"
        echo "  - SUPABASE_ANON_KEY"
        echo "  - GEMINI_API_KEY"
        echo "  - JWT_SECRET"
    fi
else
    echo "✅ .env file exists"
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "To start the application:"
echo "  📱 Frontend (port 3000): npm run dev:frontend"
echo "  🔧 Backend (port 5000):  npm run dev:backend"
echo "  🚀 Both:                npm run dev:both"
echo ""
echo "Access URLs:"
echo "  🌐 Frontend: http://localhost:3000"
echo "  🔗 Backend API: http://localhost:5000"
echo "  ❤️  Health Check: http://localhost:5000/api/health"
echo ""

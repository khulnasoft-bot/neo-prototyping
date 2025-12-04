# Project Structure - Duo Agent Sandbox MVP

Simple structure for a minimal viable product - just what we need, nothing more.

## Technology Stack

### Backend (Port 3001)
- **Node.js 18+** with **pnpm** - Runtime and package management
- **TypeScript** - Type safety
- **Express** - Simple HTTP server
- **@anthropic-ai/claude-code SDK** - Claude Code agent integration
- **Server-Sent Events (SSE)** - Streaming responses

### Frontend (Port 3000)
- **Next.js 14** - React framework with app router
- **TypeScript** - Type safety
- **shadcn/ui** - Beautiful UI components
- **Tailwind CSS** - Utility-first styling
- **EventSource API** - SSE client

### Development Tools
- **ESLint** - Code quality
- **Prettier** - Code formatting
- **nodemon** - Auto-reload for backend
- **Next.js Dev Server** - Hot reload for frontend

## Simplified Project Structure

```
claude-langgraph/
├── README.md                    # How to run the project
├── CLAUDE.md                    # Simple project context
├── .env.example                 # Environment variables template
├── .env                         # Your API keys (gitignored)
├── .gitignore                   
├── .taskmaster/                 # Task management
│   └── tasks/tasks.json        
│
├── backend/                     # Express server (Port 3001)
│   ├── package.json            
│   ├── tsconfig.json           
│   ├── src/
│   │   ├── index.ts            # Express server setup
│   │   └── routes/
│   │       └── runs.ts         # POST /runs endpoint with SSE
│   └── .env                    # ANTHROPIC_API_KEY here
│
└── frontend/                    # Next.js app (Port 3000)
    ├── package.json            
    ├── tsconfig.json           
    ├── tailwind.config.ts      
    ├── components.json         # shadcn/ui config
    ├── app/
    │   ├── layout.tsx          
    │   ├── page.tsx            # Main UI with shadcn components
    │   └── globals.css         
    └── components/
        └── agent-runner.tsx    # Component with EventSource client
```

## Key Files

### Backend
- `backend/src/index.ts` - Express server, CORS setup, serves on port 3001
- `backend/src/routes/runs.ts` - POST /runs endpoint, Claude Code SDK integration, SSE streaming

### Frontend  
- `frontend/app/page.tsx` - Main page with UI layout
- `frontend/components/agent-runner.tsx` - React component with EventSource client

## Environment Variables

### Backend (.env)
```
ANTHROPIC_API_KEY=your_key_here
PORT=3001
```

### Frontend
No API keys needed - all secure operations happen server-side.

## Running the Project

```bash
# Backend (Terminal 1)
cd backend
pnpm install
pnpm dev

# Frontend (Terminal 2)
cd frontend
pnpm install
pnpm dev
```

Then open http://localhost:3000 in your browser.

---

*This is an MVP - keep it simple and functional.*
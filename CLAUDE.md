# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Code Style

Use comments sparingly. Only comment complex or non-obvious code.

## Commands

```bash
npm run setup        # Install deps + generate Prisma client + run migrations
npm run dev          # Start dev server (http://localhost:3000) with Turbopack
npm run build        # Production build
npm run lint         # ESLint
npm test             # Run all tests (Vitest)
npm run db:reset     # Reset database (destructive)
```

Run a single test file:
```bash
npx vitest run src/components/chat/__tests__/ChatInterface.test.tsx
```

The dev server requires `NODE_OPTIONS='--require ./node-compat.cjs'` (already in npm scripts). `node-compat.cjs` patches Node.js globals for compatibility.

## Environment

Copy `.env` and set:
- `ANTHROPIC_API_KEY` — optional. Without it, a `MockLanguageModel` in `src/lib/provider.ts` is used, returning static components instead of AI-generated ones.
- `JWT_SECRET` — defaults to `"development-secret-key"` if unset.

## Architecture

### Core Concept: Virtual File System

The central abstraction is `VirtualFileSystem` (`src/lib/file-system.ts`) — an in-memory tree of `FileNode` objects. Generated React components exist only in this VFS; nothing is written to disk. The VFS supports create/read/update/delete/rename and can serialize/deserialize to plain JSON for persistence in the database.

### Data Flow

1. User sends a message via `ChatProvider` (`src/lib/contexts/chat-context.tsx`)
2. `ChatProvider` uses Vercel AI SDK's `useChat`, posting to `/api/chat` with the full VFS state serialized as `files`
3. The API route (`src/app/api/chat/route.ts`) reconstructs the VFS server-side, calls Claude with two tools:
   - `str_replace_editor` — create/str_replace/insert operations on VFS files
   - `file_manager` — rename/delete operations
4. The AI streams tool calls back; `onToolCall` in `ChatProvider` dispatches each call to `FileSystemContext.handleToolCall`, which mutates the VFS
5. `PreviewFrame` (`src/components/preview/PreviewFrame.tsx`) watches `refreshTrigger` from `FileSystemContext` and re-renders the preview by injecting transformed JSX into an iframe via `srcdoc`
6. If `projectId` is set and user is authenticated, the API route's `onFinish` saves messages + VFS snapshot to SQLite via Prisma

### JSX Preview Pipeline

`src/lib/transform/jsx-transformer.ts` uses `@babel/standalone` to transpile JSX/TSX in-browser. It builds an import map so modules can reference each other via blob URLs, handles CSS import stripping, and generates placeholder modules for missing imports. The iframe uses `allow-scripts allow-same-origin` sandbox.

### Auth

JWT-based auth in `src/lib/auth.ts` (server-only). Sessions stored in `auth-token` httpOnly cookie, 7-day expiry. Middleware (`src/middleware.ts`) guards `/api/projects` and `/api/filesystem`. Anonymous users can generate components but work is tracked client-side in `src/lib/anon-work-tracker.ts` and prompted to save on sign-up.

### Database

Prisma with SQLite (`prisma/dev.db`). The schema is the source of truth for all data structures — reference `prisma/schema.prisma` whenever you need to understand what is stored and how it relates.

Prisma client is generated to `src/generated/prisma/` (not the default location). Always import from `@/generated/prisma`, never from `@prisma/client`.

### AI Provider

`src/lib/provider.ts` exports `getLanguageModel()`:
- With `ANTHROPIC_API_KEY`: returns `anthropic("claude-haiku-4-5")` via `@ai-sdk/anthropic`
- Without key: returns `MockLanguageModel` that streams static component code

The mock generates responses across up to 4 steps keyed on `toolMessageCount` (number of `role: "tool"` messages seen so far): 0 → creates `/App.jsx`, 1 → creates a component file, 2 → patches the component with `str_replace`, 3+ → emits a final text summary. `maxSteps` is capped at 4 for the mock to prevent runaway loops.

### Key Contexts

- `FileSystemContext` (`src/lib/contexts/file-system-context.tsx`) — owns the `VirtualFileSystem` instance and exposes file operations + `handleToolCall` dispatcher
- `ChatContext` (`src/lib/contexts/chat-context.tsx`) — wraps Vercel AI SDK's `useChat`, wires tool calls to `FileSystemContext`

### Routing

- `/` — main page, anonymous or authenticated session
- `/[projectId]` — loads a saved project by ID, initializes VFS from stored data and chat history
- `/api/chat` — streaming POST endpoint (120s timeout)
- Server Actions in `src/actions/` — `create-project`, `get-project`, `get-projects`

### Path Alias

`@/` maps to `src/` (configured in `tsconfig.json`). Used throughout — e.g. `@/lib/file-system`, `@/components/ui/button`.

### Testing

Vitest with jsdom environment and `@testing-library/react`. Tests live in `__tests__/` subdirectories alongside the code they test.

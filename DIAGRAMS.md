# System Architecture Diagrams

## Overall System Flow

```
┌─────────────────────────────────────────────────────────────┐
│                        Your Workflow                         │
│  "I need to track multiple projects and their tasks"        │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    AI Agent (Claude/GPT)                     │
│  Interprets request and calls appropriate MCP tools          │
│  - Natural language understanding                            │
│  - Context awareness                                         │
│  - Multi-turn conversations                                  │
└────────────────────────┬────────────────────────────────────┘
                         │
                         │ MCP Protocol
                         │ (stdio transport)
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              MCP Server (This Project)                       │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Request Handler                                     │   │
│  │  - ListTools: Shows available tools                  │   │
│  │  - CallTool: Executes tool with parameters           │   │
│  └──────────────┬───────────────────────────────────────┘   │
│                 │                                            │
│  ┌──────────────▼───────────────────────────────────────┐   │
│  │  Tool Handlers (15 tools)                           │   │
│  │  - Project CRUD (6 tools)                           │   │
│  │  - Epic CRUD (5 tools)                              │   │
│  │  - Story CRUD (5 tools)                             │   │
│  └──────────────┬───────────────────────────────────────┘   │
│                 │                                            │
│  ┌──────────────▼───────────────────────────────────────┐   │
│  │  Database Layer                                      │   │
│  │  - Connection pooling                                │   │
│  │  - Query execution                                   │   │
│  │  - Error handling                                    │   │
│  └──────────────┬───────────────────────────────────────┘   │
└─────────────────┼────────────────────────────────────────────┘
                  │
                  │ SQL Queries
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│                 PostgreSQL Database                          │
│  ┌────────────────────────────────────────────────────┐     │
│  │  Projects Table                                    │     │
│  │  - id (UUID, PK)                                   │     │
│  │  - name, description                               │     │
│  │  - status, created_at, updated_at                  │     │
│  └──────────────┬─────────────────────────────────────┘     │
│                 │ Referenced by (1:N)                        │
│  ┌──────────────▼─────────────────────────────────────┐     │
│  │  Epics Table                                       │     │
│  │  - id (UUID, PK)                                   │     │
│  │  - project_id (FK → projects)                      │     │
│  │  - name, description, status, priority             │     │
│  │  - created_at, updated_at                          │     │
│  └──────────────┬─────────────────────────────────────┘     │
│                 │ Referenced by (1:N)                        │
│  ┌──────────────▼─────────────────────────────────────┐     │
│  │  Stories Table                                     │     │
│  │  - id (UUID, PK)                                   │     │
│  │  - epic_id (FK → epics)                            │     │
│  │  - title, description, status, priority            │     │
│  │  - estimated_hours, actual_hours                   │     │
│  │  - created_at, updated_at                          │     │
│  └────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

## Data Hierarchy

```
┌────────────────────────────────────────────────────────────┐
│                         PROJECT                             │
│  "E-commerce Platform Upgrade"                             │
│  Status: active                                            │
│  Created: 2025-10-01                                       │
└───────────────────┬────────────────────────────────────────┘
                    │
        ┌───────────┼───────────┐
        │           │           │
        ▼           ▼           ▼
    ┌────────┐  ┌────────┐  ┌────────┐
    │ EPIC 1 │  │ EPIC 2 │  │ EPIC 3 │
    └────────┘  └────────┘  └────────┘
        │
        │  "Payment Gateway Integration"
        │  Status: planned
        │  Priority: high
        │
        ├─────────┬─────────┬─────────┐
        │         │         │         │
        ▼         ▼         ▼         ▼
    ┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐
    │Story 1│ │Story 2│ │Story 3│ │Story 4│
    └───────┘ └───────┘ └───────┘ └───────┘
        │         │         │         │
        │         │         │         │
    "Research" "Stripe" "PayPal" "Testing"
    Status:    Status:  Status:  Status:
    done       in_prog  todo     todo
    3h est     8h est   6h est   4h est
    3h act     5h act   -        -
```

## Request/Response Flow

```
1. User speaks to AI Agent
   ↓
   "Create a project called 'Mobile App'"
   
2. AI Agent interprets and calls MCP tool
   ↓
   Tool: create_project
   Args: { name: "Mobile App", status: "active" }
   
3. MCP Server receives request
   ↓
   Validates input schema
   Routes to handler function
   
4. Handler executes database query
   ↓
   INSERT INTO projects (name, status) VALUES (...)
   
5. Database returns result
   ↓
   { id: "abc-123", name: "Mobile App", ... }
   
6. MCP Server formats response
   ↓
   Returns JSON result to AI Agent
   
7. AI Agent presents to user
   ↓
   "I've created the 'Mobile App' project for you!"
```

## Tool Categories

```
┌─────────────────────────────────────────────────────────┐
│                    MCP TOOLS (16)                        │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  📁 PROJECT TOOLS (6)                                   │
│  ├─ create_project      Create new project             │
│  ├─ list_projects       List all projects              │
│  ├─ get_project         Get project + epics + stories  │
│  ├─ update_project      Modify project                 │
│  ├─ delete_project      Remove project (cascade)       │
│  └─ get_project_summary Overall statistics             │
│                                                          │
│  🎯 EPIC TOOLS (5)                                      │
│  ├─ create_epic         Add epic to project            │
│  ├─ list_epics          List project's epics           │
│  ├─ get_epic            Get epic + stories             │
│  ├─ update_epic         Modify epic                    │
│  └─ delete_epic         Remove epic (cascade)          │
│                                                          │
│  ✅ STORY TOOLS (5)                                     │
│  ├─ create_story        Add story to epic              │
│  ├─ list_stories        List epic's stories            │
│  ├─ get_story           Get story details              │
│  ├─ update_story        Modify story                   │
│  └─ delete_story        Remove story                   │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

## Status State Machines

### Project Status Flow
```
    ┌────────┐
    │ active │ ←─────────┐
    └────┬───┘           │
         │               │
         ├─→ on_hold ────┤
         │               │
         ├─→ completed ──┤
         │               │
         └─→ archived ───┘
```

### Epic Status Flow
```
    ┌──────┐
    │ idea │
    └──┬───┘
       │
       ▼
    ┌─────────┐
    │ planned │
    └────┬────┘
         │
         ▼
    ┌─────────────┐
    │ in_progress │
    └────┬────────┘
         │
         ├─→ completed
         │
         └─→ cancelled
```

### Story Status Flow
```
    ┌──────┐
    │ todo │
    └──┬───┘
       │
       ▼
    ┌─────────────┐     ┌─────────┐
    │ in_progress │ ←───│ blocked │
    └──────┬──────┘     └─────────┘
           │
           ▼
       ┌────────┐
       │ review │
       └────┬───┘
            │
            ▼
         ┌──────┐
         │ done │
         └──────┘
```

## Database Relationships

```
projects                    epics                      stories
┌──────────┐               ┌──────────┐               ┌──────────┐
│ id (PK)  │───┐           │ id (PK)  │───┐           │ id (PK)  │
│ name     │   │           │ project_id│◄─┘           │ epic_id  │◄─┘
│ status   │   │  1:N      │ name     │   │  1:N      │ title    │
└──────────┘   └──────────►│ priority │   └──────────►│ priority │
                            │ status   │               │ status   │
                            └──────────┘               │ est_hours│
                                                       │ act_hours│
                                                       └──────────┘

CASCADE DELETE:
- Delete project → deletes all its epics → deletes all their stories
- Delete epic → deletes all its stories
```

## File Structure

```
c:\Users\sync\codes\tracker\
│
├── src/                          # TypeScript source code
│   ├── index.ts                  # Main MCP server (600+ lines)
│   ├── db.ts                     # Database connection & schema
│   ├── types.ts                  # TypeScript type definitions
│   ├── migrate.ts                # Database migration script
│   └── test-connection.ts        # Connection testing utility
│
├── dist/                         # Compiled JavaScript (auto-generated)
│   ├── index.js
│   ├── db.js
│   ├── types.js
│   ├── migrate.js
│   └── test-connection.js
│
├── node_modules/                 # npm dependencies
│
├── Documentation Files
│   ├── README.md                 # Full documentation
│   ├── SETUP.md                  # Setup instructions
│   ├── QUICKSTART.md             # Quick reference
│   ├── EXAMPLES.md               # Usage examples
│   ├── MCP_CONFIG.md             # Client configuration
│   ├── POSTGRES_SETUP.md         # PostgreSQL help
│   ├── PROJECT_COMPLETE.md       # Completion summary
│   └── DIAGRAMS.md               # This file
│
├── Configuration Files
│   ├── package.json              # npm configuration
│   ├── tsconfig.json             # TypeScript config
│   ├── .env.example              # Environment template
│   ├── .env                      # Your credentials (create this)
│   └── .gitignore                # Git ignore rules
│
└── schema.sql                    # SQL schema (manual setup)
```

## Development Workflow

```
┌─────────────────────────────────────────────────┐
│  1. Write TypeScript Code                       │
│     src/*.ts files                              │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  2. Compile with TypeScript                     │
│     npm run build                               │
│     → Generates dist/*.js                       │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  3. Run Compiled JavaScript                     │
│     npm start                                   │
│     → Executes dist/index.js                    │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  4. MCP Server Running                          │
│     Listening on stdio                          │
│     Ready for AI agent connections              │
└─────────────────────────────────────────────────┘
```

## Deployment Architecture

```
┌──────────────────────────────────────────────────────────┐
│  Your Windows Machine                                     │
│                                                           │
│  ┌─────────────────────────────────────────────────┐     │
│  │  Claude Desktop App                             │     │
│  │  - Reads config from claude_desktop_config.json │     │
│  │  - Spawns MCP server process                    │     │
│  │  - Communicates via stdio                       │     │
│  └──────────────────┬──────────────────────────────┘     │
│                     │                                     │
│                     │ stdio                               │
│                     │                                     │
│  ┌──────────────────▼──────────────────────────────┐     │
│  │  MCP Server Process (Node.js)                   │     │
│  │  node dist/index.js                             │     │
│  │  - Reads DATABASE_URL from environment          │     │
│  │  - Handles tool calls                           │     │
│  └──────────────────┬──────────────────────────────┘     │
│                     │                                     │
│                     │ TCP (localhost:5432)                │
│                     │                                     │
│  ┌──────────────────▼──────────────────────────────┐     │
│  │  PostgreSQL Server                              │     │
│  │  - Database: project_tracker                    │     │
│  │  - Tables: projects, epics, stories             │     │
│  └─────────────────────────────────────────────────┘     │
│                                                           │
└──────────────────────────────────────────────────────────┘
```

## Multi-Agent Support

```
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│   Claude    │       │    GPT-5    │       │   Other AI  │
│   Desktop   │       │    Client   │       │   Agent     │
└──────┬──────┘       └──────┬──────┘       └──────┬──────┘
       │                     │                     │
       │ MCP                 │ MCP                 │ MCP
       │                     │                     │
       └──────────┬──────────┴──────────┬──────────┘
                  │                     │
                  ▼                     ▼
           ┌──────────────────────────────────┐
           │     MCP Server (This Project)    │
           │  All agents use same interface   │
           └─────────────┬────────────────────┘
                         │
                         ▼
                ┌─────────────────┐
                │   PostgreSQL    │
                │  Single source  │
                │   of truth      │
                └─────────────────┘

Benefits:
✓ All agents see same data
✓ No synchronization needed
✓ Consistent state across sessions
✓ Changes from one agent visible to others
```

## Time Tracking Flow

```
Story Created
└─ estimated_hours: 8
   actual_hours: null
   status: todo

↓ Start Work

Story Updated
└─ estimated_hours: 8
   actual_hours: null
   status: in_progress

↓ Complete Work

Story Updated
└─ estimated_hours: 8
   actual_hours: 10
   status: done

↓ Analysis

Compare: 10 actual vs 8 estimated = +2 hours over
Learn: Future estimates for similar work should account for this
```

This visual guide helps understand how all components work together!

# Project Tracker - Quick Reference

## 🚀 Quick Start

```powershell
# 1. Install dependencies
npm install

# 2. Create .env file
copy .env.example .env
# Edit .env with your PostgreSQL credentials

# 3. Create database in PostgreSQL
# CREATE DATABASE project_tracker;

# 4. Run migrations
npm run build
npm run db:migrate

# 5. Test connection
npm run db:test

# 6. Start server
npm start
```

## 📊 Hierarchy

```
Project (e.g., "Mobile App")
  └─ Epic (e.g., "User Authentication")
      └─ Story (e.g., "Implement login form")
```

## 🎯 Status Values

### Projects
- `active` | `on_hold` | `completed` | `archived`

### Epics
- `idea` | `planned` | `in_progress` | `completed` | `cancelled`

### Stories
- `todo` | `in_progress` | `review` | `done` | `blocked`

### Priorities (All Entities)
- `low` | `medium` | `high` | `critical`

## 🔧 Available MCP Tools

### Projects
- `create_project` - Create new project
- `list_projects` - List all projects
- `get_project` - Get project with all epics/stories
- `update_project` - Update project details
- `delete_project` - Delete project (cascades)
- `get_project_summary` - Overview of all projects

### Epics
- `create_epic` - Create new epic in project
- `list_epics` - List epics in project
- `get_epic` - Get epic with all stories
- `update_epic` - Update epic details
- `delete_epic` - Delete epic (cascades)

### Stories
- `create_story` - Create new story in epic
- `list_stories` - List stories in epic
- `get_story` - Get story details
- `update_story` - Update story details
- `delete_story` - Delete story

## 💬 Example Prompts for AI Agents

```
"Create a project called 'Website Redesign'"

"Add an epic 'Homepage Refresh' to the Website Redesign project"

"Create a story 'Update hero section' in the Homepage Refresh epic"

"Show me all my active projects"

"What's the status of the Website Redesign project?"

"Update the 'Update hero section' story to in_progress status"

"I spent 3 hours on the hero section story, update the actual hours"

"Mark the hero section story as done"

"List all blocked stories across all projects"

"Give me a summary of all projects"
```

## 🔌 Claude Desktop Setup

1. Find config file: `%APPDATA%\Claude\claude_desktop_config.json`

2. Add server:
```json
{
  "mcpServers": {
    "project-tracker": {
      "command": "node",
      "args": ["__BASE_DIR__/dist/index.js"],
      "env": {
        "DATABASE_URL": "postgresql://user:pass@localhost:5432/project_tracker"
      }
    }
  }
}
```

3. Restart Claude Desktop

## 📝 Database Schema

### projects
- id (UUID), name, description, status, created_at, updated_at

### epics
- id (UUID), project_id, name, description, status, priority, created_at, updated_at

### stories
- id (UUID), epic_id, title, description, status, priority, 
  estimated_hours, actual_hours, created_at, updated_at

## 🛠️ NPM Scripts

```powershell
npm run build        # Compile TypeScript
npm run watch        # Watch mode for development
npm start           # Start MCP server
npm run dev         # Build and start
npm run db:migrate  # Create/update database schema
npm run db:test     # Test database connection
```

## 🐛 Troubleshooting

### "Connection refused"
- PostgreSQL is not running
- Check if service is started

### "Authentication failed"
- Wrong credentials in .env
- Check username/password

### "Database does not exist"
- Create it: `CREATE DATABASE project_tracker;`

### "Tables not found"
- Run migrations: `npm run db:migrate`

## 📁 File Structure

```
tracker/
├── src/
│   ├── index.ts          # Main MCP server
│   ├── db.ts             # Database connection & schema
│   ├── types.ts          # TypeScript types
│   ├── migrate.ts        # Database migration script
│   └── test-connection.ts # Connection test script
├── dist/                 # Compiled JavaScript
├── .env                  # Database credentials (create this)
├── .env.example          # Example environment file
├── schema.sql            # SQL schema (for manual setup)
├── package.json          # Node dependencies
├── tsconfig.json         # TypeScript config
├── README.md             # Full documentation
├── SETUP.md              # Setup instructions
├── MCP_CONFIG.md         # MCP client configuration
├── EXAMPLES.md           # Usage examples
└── QUICKSTART.md         # This file
```

## 🎉 Benefits

✅ **Centralized** - One database for all projects  
✅ **Structured** - Consistent hierarchy and fields  
✅ **Accessible** - AI agents can read/write naturally  
✅ **Persistent** - No lost files, everything in PostgreSQL  
✅ **Collaborative** - Multiple AI agents access same data  
✅ **Trackable** - Time estimates, priorities, status history  

## 📚 More Information

- Full docs: `README.md`
- Setup guide: `SETUP.md`
- Examples: `EXAMPLES.md`
- MCP config: `MCP_CONFIG.md`

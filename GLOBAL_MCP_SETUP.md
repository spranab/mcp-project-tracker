# Global MCP Configuration Guide

This guide shows you how to make the Project Tracker MCP server available globally in VS Code, across all workspaces, with optional auto-approval of tools.

## Quick Setup

### Step 1: Open User Settings

1. Press `Ctrl+Shift+P` (Windows/Linux) or `Cmd+Shift+P` (Mac)
2. Type: **"Preferences: Open User Settings (JSON)"**
3. Press Enter

### Step 2: Add MCP Configuration

Add this to your User Settings JSON file:

```jsonc
{
  "github.copilot.chat.experimental.mcpServers": {
    "projectTracker": {
      "type": "stdio",
      "command": "node",
      "args": [
        "__BASE_PATH__/dist/index.js"
      ],
      "env": {
        "DATABASE_URL": "postgresql://username:password@localhost:5432/project_tracker"
      }
    }
  },
  
  // Auto-approve all tools from this server
  "github.copilot.chat.tools.autoApprove": [
    "projectTracker.*"
  ]
}
```

**Important:** Replace the path and database URL with your actual values!

### Step 3: Reload VS Code

1. Press `Ctrl+Shift+P`
2. Type: **"Developer: Reload Window"**
3. Press Enter

## Auto-Approval Options

### Option 1: Approve All Tools (Recommended)

Auto-approve every tool from this MCP server:

```jsonc
"github.copilot.chat.tools.autoApprove": [
  "projectTracker.*"
]
```

### Option 2: Approve Specific Tools Only

Only auto-approve certain tools:

```jsonc
"github.copilot.chat.tools.autoApprove": [
  "projectTracker.create_project",
  "projectTracker.list_projects",
  "projectTracker.get_project",
  "projectTracker.create_epic",
  "projectTracker.create_story"
]
```

### Option 3: No Auto-Approval

Simply omit the `autoApprove` setting. You'll need to manually approve each tool call.

## Complete Example

Here's a complete User Settings configuration:

```jsonc
{
  // Other VS Code settings...
  
  "github.copilot.chat.experimental.mcpServers": {
    "projectTracker": {
      "type": "stdio",
      "command": "node",
      "args": [
        "__BASE_PATH__/dist/index.js"
      ],
      "env": {
        "DATABASE_URL": "postgresql://username:password@localhost:5432/project_tracker"
      }
    },
    
    // You can add other MCP servers here too
    "anotherServer": {
      "type": "stdio",
      "command": "node",
      "args": ["path/to/another/server.js"]
    }
  },
  
  "github.copilot.chat.tools.autoApprove": [
    "projectTracker.*",
    "anotherServer.specificTool"
  ]
}
```

## Verification

After setup, verify it's working:

1. Open any workspace in VS Code
2. Open GitHub Copilot Chat (Ctrl+Alt+I)
3. Type: `@workspace what MCP servers are available?`
4. You should see "projectTracker" in the list
5. Try using it: `create a project called "Test Project"`

## Workspace vs User Settings

### User Settings (Global)
- **Location:** User Settings JSON
- **Scope:** Available in ALL workspaces
- **Best for:** Servers you use frequently across multiple projects

### Workspace Settings (Local)
- **Location:** `.vscode/mcp.json` or workspace settings
- **Scope:** Only available in that specific workspace
- **Best for:** Project-specific MCP servers

## Troubleshooting

### Server Not Showing Up

1. Check the path to `dist/index.js` is correct
2. Make sure you've built the server: `npm run build`
3. Reload VS Code window
4. Check VS Code Output panel for errors (View → Output → GitHub Copilot Chat)

### Tools Still Asking for Approval

1. Check the `autoApprove` pattern matches your server name
2. Pattern format: `"serverName.toolName"` or `"serverName.*"`
3. Server name must match exactly (case-sensitive)
4. Reload VS Code after changing settings

### Database Connection Errors

1. Verify your `DATABASE_URL` is correct
2. Test connection: `npm run db:test`
3. Check PostgreSQL is running: `pg_isready -h localhost -p 5432`
4. Verify user permissions

## Security Considerations

### Auto-Approval Risks

When you auto-approve tools:
- ✅ Faster workflow, no manual approval needed
- ⚠️ Tools can modify your database without confirmation
- ⚠️ Be careful with delete operations

### Recommendation

Start without auto-approval to understand what each tool does, then add auto-approval once you're comfortable.

### Alternative: Approve Safe Operations Only

```jsonc
"github.copilot.chat.tools.autoApprove": [
  // Safe read-only operations
  "projectTracker.list_projects",
  "projectTracker.get_project",
  "projectTracker.list_epics",
  "projectTracker.get_epic",
  "projectTracker.list_stories",
  "projectTracker.get_story",
  "projectTracker.search_*",
  
  // Exclude dangerous operations (delete, update)
  // These will still require manual approval
]
```

## Path Configuration for Different Systems

### Windows
```jsonc
"args": ["__BASE_PATH__/dist/index.js"]
```

### macOS/Linux
```jsonc
"args": ["/Users/username/projects/tracker/dist/index.js"]
```

### Using Environment Variables
```jsonc
"args": ["${env:HOME}/projects/tracker/dist/index.js"]
```

## Multiple Environments

If you have dev/staging/production databases:

```jsonc
"github.copilot.chat.experimental.mcpServers": {
  "projectTracker-dev": {
    "type": "stdio",
    "command": "node",
    "args": ["C:/path/to/tracker/dist/index.js"],
    "env": {
      "DATABASE_URL": "postgresql://user:pass@localhost:5432/tracker_dev"
    }
  },
  "projectTracker-prod": {
    "type": "stdio",
    "command": "node",
    "args": ["C:/path/to/tracker/dist/index.js"],
    "env": {
      "DATABASE_URL": "postgresql://user:pass@prod-server:5432/tracker_prod"
    }
  }
}
```

Then reference them as `@projectTracker-dev` or `@projectTracker-prod` in chat.

## Next Steps

1. ✅ Configure global MCP settings
2. ✅ Set up auto-approval (optional)
3. ✅ Reload VS Code
4. 🚀 Start using the tracker: `@workspace create a new project`

See [STATUS_AND_CONTEXT_GUIDE.md](STATUS_AND_CONTEXT_GUIDE.md) for usage examples!

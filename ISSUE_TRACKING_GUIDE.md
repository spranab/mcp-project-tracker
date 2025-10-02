# Issue Tracking Guide

Your project tracker now includes comprehensive issue tracking for bugs, technical debt, security vulnerabilities, and more - all tied to your projects!

## 🐛 What Can You Track?

### Issue Types
- **bug** - Software defects and errors
- **defect** - Quality issues and incorrect behavior
- **technical_debt** - Code that needs refactoring
- **dependency** - External library or API issues
- **infrastructure** - Server, database, deployment problems
- **security** - Vulnerabilities and security concerns
- **performance** - Slow code, optimization needed
- **documentation** - Missing or incorrect docs

### Severity Levels
- **critical** - System down, data loss, security breach
- **high** - Major functionality broken
- **medium** - Feature partially broken, workaround exists
- **low** - Minor issue, cosmetic problems

### Status Options
- **open** - Newly reported, not started
- **in_progress** - Currently being worked on
- **resolved** - Fixed and deployed
- **closed** - Verified as fixed
- **wont_fix** - Decided not to fix

### Priority Levels
- **urgent** - Drop everything and fix now
- **high** - Fix soon, major impact
- **medium** - Normal priority
- **low** - Fix when convenient

## 🚀 Available Tools

### Create Issue
```typescript
create_issue({
  project_id: "project-uuid-here",
  title: "Login button not responding on mobile",
  description: "When users tap the login button on iOS Safari, nothing happens. Chrome works fine.",
  issue_type: "bug",
  severity: "high",
  priority: "urgent",
  reported_by: "customer-support",
  assigned_to: "john.doe",
  environment: "production",
  tags: ["mobile", "ios", "login"],
  metadata: {
    browser: "Safari 17",
    ios_version: "17.2",
    affected_users: 150
  }
})
```

### List Issues
```typescript
// All open issues for a project
list_issues({ 
  project_id: "project-uuid",
  status: "open" 
})

// Critical bugs
list_issues({ 
  project_id: "project-uuid",
  issue_type: "bug",
  severity: "critical" 
})

// My assigned issues
list_issues({ 
  assigned_to: "john.doe",
  status: "in_progress" 
})

// Security issues
list_issues({ 
  project_id: "project-uuid",
  issue_type: "security" 
})

// Production bugs
list_issues({ 
  project_id: "project-uuid",
  issue_type: "bug",
  tag: "production"
})
```

### Search Issues
```typescript
// Search across all issues in a project
search_issues({ 
  keyword: "authentication",
  project_id: "project-uuid" 
})

// Global search across all projects
search_issues({ 
  keyword: "database connection" 
})
```

### Get Issue Details
```typescript
get_issue({ issue_id: "issue-uuid" })
```

### Update Issue
```typescript
// Mark as resolved
update_issue({
  issue_id: "issue-uuid",
  status: "resolved",
  resolved_date: "2025-10-01T14:30:00Z"
})

// Reassign
update_issue({
  issue_id: "issue-uuid",
  assigned_to: "jane.smith"
})

// Change severity
update_issue({
  issue_id: "issue-uuid",
  severity: "critical",
  priority: "urgent"
})
```

### Delete Issue
```typescript
delete_issue({ issue_id: "issue-uuid" })
```

## 💡 Common Use Cases

### 1. Bug Reporting
When a user reports a bug:
```typescript
create_issue({
  project_id: "mobile-app-uuid",
  title: "App crashes when uploading large images",
  description: "Users report the app crashes when uploading images larger than 10MB. Stack trace attached in metadata.",
  issue_type: "bug",
  severity: "high",
  priority: "high",
  reported_by: "customer-support",
  environment: "production",
  tags: ["crash", "upload", "mobile"],
  metadata: {
    stack_trace: "...",
    device: "iPhone 15 Pro",
    app_version: "2.3.1"
  }
})
```

### 2. Security Vulnerability
Found a security issue:
```typescript
create_issue({
  project_id: "web-app-uuid",
  title: "SQL Injection vulnerability in user search",
  description: "The user search endpoint doesn't sanitize input, allowing SQL injection attacks.",
  issue_type: "security",
  severity: "critical",
  priority: "urgent",
  reported_by: "security-audit",
  assigned_to: "security-team",
  environment: "production",
  tags: ["sql-injection", "urgent", "security-audit"],
  metadata: {
    cve_id: "CVE-2025-12345",
    endpoint: "/api/users/search",
    discovery_date: "2025-10-01"
  }
})
```

### 3. Technical Debt
Track code that needs refactoring:
```typescript
create_issue({
  project_id: "backend-uuid",
  title: "Legacy authentication code needs refactoring",
  description: "The auth module uses deprecated libraries and is difficult to maintain. Should migrate to modern JWT approach.",
  issue_type: "technical_debt",
  severity: "medium",
  priority: "medium",
  reported_by: "code-review",
  assigned_to: "backend-team",
  tags: ["refactoring", "auth", "legacy-code"],
  metadata: {
    lines_of_code: 2500,
    cyclomatic_complexity: 45,
    test_coverage: "30%"
  }
})
```

### 4. Performance Issue
Slow code needs optimization:
```typescript
create_issue({
  project_id: "api-uuid",
  title: "Product search endpoint is slow (>5s response time)",
  description: "The /api/products/search endpoint takes over 5 seconds to respond with large result sets.",
  issue_type: "performance",
  severity: "high",
  priority: "high",
  reported_by: "monitoring-system",
  assigned_to: "performance-team",
  environment: "production",
  tags: ["slow-query", "database", "search"],
  metadata: {
    avg_response_time: "5.2s",
    p95_response_time: "8.1s",
    affected_endpoint: "/api/products/search",
    query: "SELECT * FROM products WHERE..."
  }
})
```

### 5. Dependency Issue
External library problem:
```typescript
create_issue({
  project_id: "frontend-uuid",
  title: "React Router v6 breaking changes",
  description: "Need to upgrade React Router from v5 to v6. Multiple breaking changes require code updates.",
  issue_type: "dependency",
  severity: "low",
  priority: "medium",
  reported_by: "dependency-bot",
  assigned_to: "frontend-team",
  tags: ["upgrade", "react-router", "breaking-changes"],
  metadata: {
    current_version: "5.3.0",
    target_version: "6.20.0",
    breaking_changes: ["useHistory → useNavigate", "Route children prop"]
  }
})
```

## 📊 Workflow Examples

### Daily Standup
```typescript
// What issues am I working on?
list_issues({ 
  assigned_to: "my-name",
  status: "in_progress" 
})

// What's blocking the team?
list_issues({ 
  project_id: "current-project",
  severity: "critical",
  status: "open"
})
```

### Sprint Planning
```typescript
// High priority bugs for this sprint
list_issues({ 
  project_id: "project-uuid",
  issue_type: "bug",
  priority: "high",
  status: "open",
  limit: 20
})

// Technical debt to tackle
list_issues({ 
  project_id: "project-uuid",
  issue_type: "technical_debt",
  severity: "medium"
})
```

### Production Incident
```typescript
// Create critical bug
const issue = await create_issue({
  project_id: "prod-system",
  title: "Payment processing down",
  description: "Payment gateway returning 500 errors. All transactions failing.",
  issue_type: "bug",
  severity: "critical",
  priority: "urgent",
  reported_by: "monitoring",
  assigned_to: "on-call-engineer",
  environment: "production",
  tags: ["incident", "payment", "outage"]
})

// Track resolution
await update_issue({
  issue_id: issue.id,
  status: "in_progress"
})

// Close when fixed
await update_issue({
  issue_id: issue.id,
  status: "resolved",
  resolved_date: new Date().toISOString(),
  metadata: {
    root_cause: "Database connection pool exhausted",
    fix: "Increased pool size from 10 to 50",
    downtime_minutes: 23
  }
})
```

### Security Audit
```typescript
// All security issues
list_issues({ 
  issue_type: "security",
  status: "open" 
})

// Critical security issues across all projects
list_issues({ 
  issue_type: "security",
  severity: "critical" 
})
```

## 🔍 Filtering & Searching

### Complex Filters
```typescript
// Open bugs assigned to me
list_issues({
  issue_type: "bug",
  status: "open",
  assigned_to: "my-name"
})

// High severity issues in production
list_issues({
  severity: "high",
  tag: "production"
})

// All performance issues
list_issues({
  project_id: "project-uuid",
  issue_type: "performance"
})
```

### Full-Text Search
```typescript
// Find authentication-related issues
search_issues({ keyword: "authentication" })

// Find database issues in specific project
search_issues({ 
  keyword: "database",
  project_id: "project-uuid" 
})
```

## 📈 Best Practices

### 1. Use Descriptive Titles
❌ Bad: "Button broken"
✅ Good: "Login button unresponsive on mobile Safari iOS 17"

### 2. Include Environment
Always specify where the issue occurs:
- `production` - Live system
- `staging` - Pre-production environment
- `development` - Dev environment

### 3. Tag Appropriately
Use consistent tags:
- `urgent`, `blocker` - Immediate attention needed
- `frontend`, `backend`, `mobile` - Component affected
- `v2.1`, `sprint-23` - Version or sprint

### 4. Add Metadata
Include technical details in metadata:
```typescript
metadata: {
  browser: "Chrome 120",
  os: "Windows 11",
  stack_trace: "...",
  affected_users: 500,
  error_code: "ERR_CONNECTION_TIMEOUT"
}
```

### 5. Update Status Regularly
Keep issues current:
- Move to `in_progress` when you start
- Add `resolved_date` when fixed
- Change to `closed` after verification

### 6. Link to Projects
Always set `project_id` so issues are properly tracked and cascade-deleted with projects.

## 🎯 Issue Lifecycle

```
┌──────┐    Start Work    ┌─────────────┐    Deploy    ┌──────────┐
│ open │ ───────────────> │ in_progress │ ──────────> │ resolved │
└──────┘                  └─────────────┘              └──────────┘
   │                                                         │
   │                                                    Verify │
   │                                                         ↓
   │          Won't Fix                                 ┌────────┐
   └──────────────────────────────────────────────────> │ closed │
                                                        └────────┘
```

## 🔗 Integration with Projects

Issues are tied to projects via foreign key:
- Issues automatically deleted when project is deleted
- List all issues for a project
- Track issue counts per project
- Filter issues by project

## 🚀 Quick Start

### Report Your First Issue
```typescript
create_issue({
  project_id: "your-project-id",
  title: "Testing the issue tracker",
  description: "This is my first issue in the tracker!",
  issue_type: "bug",
  severity: "low",
  tags: ["test"]
})
```

### Find It
```typescript
list_issues({ 
  project_id: "your-project-id" 
})
```

### Fix It
```typescript
update_issue({
  issue_id: "issue-id",
  status: "resolved",
  resolved_date: new Date().toISOString()
})
```

Now you have comprehensive issue tracking tied directly to your projects! 🎉

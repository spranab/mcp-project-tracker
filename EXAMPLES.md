# Example Workflow with Project Tracker

This document shows how AI agents can interact with your project tracker.

## Initial Setup

First, ensure the database is set up and the MCP server is configured with your AI agent (Claude, GPT-5, etc.).

## Example 1: Starting a New Project

**You:** "I want to start tracking a new project for building a mobile app. Can you create a project called 'Fitness Tracker App'?"

**Agent uses:** `create_project`
```json
{
  "name": "Fitness Tracker App",
  "description": "A mobile application for tracking workouts and nutrition",
  "status": "active"
}
```

**Result:** Project created with UUID `abc-123-def`

---

## Example 2: Breaking Down into Epics

**You:** "Let's add some major features as epics. I'm thinking:
1. User authentication and profiles
2. Workout tracking
3. Nutrition logging
4. Social features"

**Agent uses:** `create_epic` (multiple times)

1. Creates "User Authentication & Profiles" epic (priority: critical, status: planned)
2. Creates "Workout Tracking" epic (priority: high, status: idea)
3. Creates "Nutrition Logging" epic (priority: high, status: idea)
4. Creates "Social Features" epic (priority: medium, status: idea)

---

## Example 3: Adding Stories to an Epic

**You:** "For the User Authentication epic, break it down into specific tasks"

**Agent uses:** `create_story` (multiple times in the auth epic)

1. "Design user registration flow" - 3 estimated hours
2. "Implement email/password authentication" - 8 estimated hours
3. "Add OAuth providers (Google, Apple)" - 12 estimated hours
4. "Create user profile page" - 5 estimated hours
5. "Implement password reset flow" - 4 estimated hours

---

## Example 4: Tracking Progress

**You:** "I finished the user registration flow. It took me 4 hours."

**Agent uses:** `update_story`
```json
{
  "story_id": "story-uuid-1",
  "status": "done",
  "actual_hours": 4
}
```

---

## Example 5: Getting Status Overview

**You:** "Show me the current status of the Fitness Tracker App project"

**Agent uses:** `get_project`

**Returns:**
```
Project: Fitness Tracker App (Active)
Created: 2025-10-01

Epics (4):

1. User Authentication & Profiles [PLANNED] - Critical Priority
   Stories (5):
   - ✓ Design user registration flow (Done)
   - □ Implement email/password authentication (Todo)
   - □ Add OAuth providers (Todo)
   - □ Create user profile page (Todo)
   - □ Implement password reset flow (Todo)

2. Workout Tracking [IDEA] - High Priority
   Stories (0)

3. Nutrition Logging [IDEA] - High Priority
   Stories (0)

4. Social Features [IDEA] - Medium Priority
   Stories (0)

Progress: 1/5 stories completed in active epics
Time: 4 hours actual vs 3 hours estimated on completed work
```

---

## Example 6: Adjusting Plans

**You:** "The OAuth integration is more complex than expected. Update the estimate to 20 hours and mark it as high priority."

**Agent uses:** `update_story`
```json
{
  "story_id": "oauth-story-uuid",
  "estimated_hours": 20,
  "priority": "high"
}
```

---

## Example 7: Moving Epic to Next Stage

**You:** "We're ready to start working on the Workout Tracking epic. Change its status to planned."

**Agent uses:** `update_epic`
```json
{
  "epic_id": "workout-epic-uuid",
  "status": "planned"
}
```

---

## Example 8: Cross-Project View

**You:** "Give me a summary of all my projects"

**Agent uses:** `get_project_summary`

**Returns:**
```
Summary of All Projects:

1. Fitness Tracker App (Active)
   - 4 epics, 5 stories
   - 1 completed stories
   - 32 total estimated hours
   - 4 actual hours logged

2. E-commerce Platform Upgrade (Active)
   - 3 epics, 12 stories
   - 8 completed stories
   - 65 total estimated hours
   - 58 actual hours logged

3. Marketing Website Redesign (Completed)
   - 2 epics, 8 stories
   - 8 completed stories
   - 40 estimated hours
   - 42 actual hours logged
```

---

## Example 9: Handling Blockers

**You:** "The OAuth integration is blocked because we're waiting for API approval from Google. Mark it as blocked."

**Agent uses:** `update_story`
```json
{
  "story_id": "oauth-story-uuid",
  "status": "blocked"
}
```

---

## Example 10: Project Completion

**You:** "All stories are done for the Marketing Website Redesign project. Mark it as completed."

**Agent uses:** `update_project`
```json
{
  "project_id": "marketing-project-uuid",
  "status": "completed"
}
```

---

## Benefits You'll Experience

### 1. **No More File Chaos**
Instead of having multiple text files or notes scattered around:
- `project_ideas.txt`
- `tasks_oct1.md`
- `completed_tasks.txt`
- `sprint_notes.docx`

Everything is in one structured database.

### 2. **Natural Language Interaction**
You can ask:
- "What am I working on?"
- "What's left to do for the fitness app?"
- "How much time have I spent this week?"
- "Show me all high-priority tasks"

The AI agent understands context and can query the tracker appropriately.

### 3. **Consistent Structure**
Every project follows the same hierarchy:
- Project → Epic → Story
- Consistent status values
- Priority tracking
- Time estimation vs actual

### 4. **Multi-Agent Support**
- Claude can update a story status
- GPT-5 can read the same data
- All agents work with the same source of truth
- No synchronization issues

### 5. **Historical Tracking**
- Timestamps on everything
- See when projects were created
- Track how long things actually take
- Learn from past estimates

### 6. **Easy Reporting**
Ask questions like:
- "Which projects are on hold?"
- "What stories are blocked?"
- "How many hours did I estimate vs actual for the last project?"
- "What's my highest priority work right now?"

---

## Tips for Effective Use

1. **Start with Projects**: Create a project for each major initiative
2. **Use Epics for Features**: Group related stories into epics
3. **Keep Stories Small**: Stories should be completable in a few hours to a few days
4. **Update Status Regularly**: Ask your AI agent to update statuses as you work
5. **Track Time**: Record estimated and actual hours to improve future estimates
6. **Use Priorities**: Mark what's important so the AI can help prioritize
7. **Review Regularly**: Ask for project summaries weekly

---

## Advanced Usage

### Filter by Status
"Show me all projects that are on hold"
"List all stories that are blocked"

### Time Analysis
"How much time have I spent on the Fitness Tracker App?"
"Compare estimated vs actual hours for completed stories"

### Priority Management
"What are all my critical priority items across all projects?"
"Show me high-priority tasks in active projects"

### Planning
"Create 5 stories for the new Dashboard epic"
"Break down the API integration epic into smaller tasks"

### Progress Tracking
"What percentage of stories are done in the Fitness Tracker App?"
"How many stories did I complete this week?"

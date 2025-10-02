#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { pool, query } from './db.js';
import { Project, Epic, Story, ProjectWithDetails, Summary, StatusUpdate, Context, Issue } from './types.js';

// Define available tools
const TOOLS: Tool[] = [
  {
    name: 'create_project',
    description: 'Create a new project to organize epics and stories',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the project',
        },
        description: {
          type: 'string',
          description: 'Detailed description of the project',
        },
        status: {
          type: 'string',
          enum: ['active', 'on_hold', 'completed', 'archived'],
          description: 'Current status of the project',
          default: 'active',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'list_projects',
    description: 'List all projects with optional status filter',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['active', 'on_hold', 'completed', 'archived'],
          description: 'Filter projects by status',
        },
      },
    },
  },
  {
    name: 'get_project',
    description: 'Get detailed information about a specific project including all its epics and stories',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'UUID of the project',
        },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'update_project',
    description: 'Update project information',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'UUID of the project to update',
        },
        name: {
          type: 'string',
          description: 'New name for the project',
        },
        description: {
          type: 'string',
          description: 'New description for the project',
        },
        status: {
          type: 'string',
          enum: ['active', 'on_hold', 'completed', 'archived'],
          description: 'New status for the project',
        },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'delete_project',
    description: 'Delete a project and all its associated epics and stories',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'UUID of the project to delete',
        },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'create_epic',
    description: 'Create a new epic (idea) within a project',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'UUID of the parent project',
        },
        name: {
          type: 'string',
          description: 'Name of the epic',
        },
        description: {
          type: 'string',
          description: 'Detailed description of the epic',
        },
        status: {
          type: 'string',
          enum: ['idea', 'planned', 'in_progress', 'completed', 'cancelled'],
          description: 'Current status of the epic',
          default: 'idea',
        },
        priority: {
          type: 'string',
          enum: ['low', 'medium', 'high', 'critical'],
          description: 'Priority level of the epic',
          default: 'medium',
        },
      },
      required: ['project_id', 'name'],
    },
  },
  {
    name: 'list_epics',
    description: 'List all epics for a specific project',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'UUID of the project',
        },
        status: {
          type: 'string',
          enum: ['idea', 'planned', 'in_progress', 'completed', 'cancelled'],
          description: 'Filter epics by status',
        },
      },
      required: ['project_id'],
    },
  },
  {
    name: 'get_epic',
    description: 'Get detailed information about a specific epic including all its stories',
    inputSchema: {
      type: 'object',
      properties: {
        epic_id: {
          type: 'string',
          description: 'UUID of the epic',
        },
      },
      required: ['epic_id'],
    },
  },
  {
    name: 'update_epic',
    description: 'Update epic information',
    inputSchema: {
      type: 'object',
      properties: {
        epic_id: {
          type: 'string',
          description: 'UUID of the epic to update',
        },
        name: {
          type: 'string',
          description: 'New name for the epic',
        },
        description: {
          type: 'string',
          description: 'New description for the epic',
        },
        status: {
          type: 'string',
          enum: ['idea', 'planned', 'in_progress', 'completed', 'cancelled'],
          description: 'New status for the epic',
        },
        priority: {
          type: 'string',
          enum: ['low', 'medium', 'high', 'critical'],
          description: 'New priority for the epic',
        },
      },
      required: ['epic_id'],
    },
  },
  {
    name: 'delete_epic',
    description: 'Delete an epic and all its associated stories',
    inputSchema: {
      type: 'object',
      properties: {
        epic_id: {
          type: 'string',
          description: 'UUID of the epic to delete',
        },
      },
      required: ['epic_id'],
    },
  },
  {
    name: 'create_story',
    description: 'Create a new story within an epic',
    inputSchema: {
      type: 'object',
      properties: {
        epic_id: {
          type: 'string',
          description: 'UUID of the parent epic',
        },
        title: {
          type: 'string',
          description: 'Title of the story',
        },
        description: {
          type: 'string',
          description: 'Detailed description of the story',
        },
        status: {
          type: 'string',
          enum: ['todo', 'in_progress', 'review', 'done', 'blocked'],
          description: 'Current status of the story',
          default: 'todo',
        },
        priority: {
          type: 'string',
          enum: ['low', 'medium', 'high', 'critical'],
          description: 'Priority level of the story',
          default: 'medium',
        },
        estimated_hours: {
          type: 'number',
          description: 'Estimated hours to complete the story',
        },
        actual_hours: {
          type: 'number',
          description: 'Actual hours spent on the story',
        },
      },
      required: ['epic_id', 'title'],
    },
  },
  {
    name: 'list_stories',
    description: 'List all stories for a specific epic',
    inputSchema: {
      type: 'object',
      properties: {
        epic_id: {
          type: 'string',
          description: 'UUID of the epic',
        },
        status: {
          type: 'string',
          enum: ['todo', 'in_progress', 'review', 'done', 'blocked'],
          description: 'Filter stories by status',
        },
      },
      required: ['epic_id'],
    },
  },
  {
    name: 'get_story',
    description: 'Get detailed information about a specific story',
    inputSchema: {
      type: 'object',
      properties: {
        story_id: {
          type: 'string',
          description: 'UUID of the story',
        },
      },
      required: ['story_id'],
    },
  },
  {
    name: 'update_story',
    description: 'Update story information',
    inputSchema: {
      type: 'object',
      properties: {
        story_id: {
          type: 'string',
          description: 'UUID of the story to update',
        },
        title: {
          type: 'string',
          description: 'New title for the story',
        },
        description: {
          type: 'string',
          description: 'New description for the story',
        },
        status: {
          type: 'string',
          enum: ['todo', 'in_progress', 'review', 'done', 'blocked'],
          description: 'New status for the story',
        },
        priority: {
          type: 'string',
          enum: ['low', 'medium', 'high', 'critical'],
          description: 'New priority for the story',
        },
        estimated_hours: {
          type: 'number',
          description: 'New estimated hours for the story',
        },
        actual_hours: {
          type: 'number',
          description: 'New actual hours for the story',
        },
      },
      required: ['story_id'],
    },
  },
  {
    name: 'delete_story',
    description: 'Delete a story',
    inputSchema: {
      type: 'object',
      properties: {
        story_id: {
          type: 'string',
          description: 'UUID of the story to delete',
        },
      },
      required: ['story_id'],
    },
  },
  {
    name: 'get_project_summary',
    description: 'Get a comprehensive summary of all projects with counts of epics and stories',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'create_summary',
    description: 'Create a new summary/note to track important information, decisions, or AI-generated content',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Title of the summary',
        },
        content: {
          type: 'string',
          description: 'Full content of the summary',
        },
        summary_type: {
          type: 'string',
          enum: ['general', 'project', 'epic', 'story', 'sprint', 'meeting', 'decision', 'technical', 'user_story', 'release_notes'],
          description: 'Type/category of the summary',
          default: 'general',
        },
        related_entity_type: {
          type: 'string',
          enum: ['project', 'epic', 'story'],
          description: 'Type of related entity (optional)',
        },
        related_entity_id: {
          type: 'string',
          description: 'UUID of related project, epic, or story (optional)',
        },
        tags: {
          type: 'array',
          items: {
            type: 'string',
          },
          description: 'Tags for categorizing and searching summaries',
        },
        metadata: {
          type: 'object',
          description: 'Additional metadata as key-value pairs',
        },
      },
      required: ['title', 'content'],
    },
  },
  {
    name: 'list_summaries',
    description: 'List summaries with optional filters for type, tags, or related entities',
    inputSchema: {
      type: 'object',
      properties: {
        summary_type: {
          type: 'string',
          enum: ['general', 'project', 'epic', 'story', 'sprint', 'meeting', 'decision', 'technical', 'user_story', 'release_notes'],
          description: 'Filter by summary type',
        },
        related_entity_type: {
          type: 'string',
          enum: ['project', 'epic', 'story'],
          description: 'Filter by related entity type',
        },
        related_entity_id: {
          type: 'string',
          description: 'Filter by specific entity UUID',
        },
        tag: {
          type: 'string',
          description: 'Filter by tag',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of summaries to return (default: 50)',
          default: 50,
        },
      },
    },
  },
  {
    name: 'get_summary',
    description: 'Get a specific summary by ID',
    inputSchema: {
      type: 'object',
      properties: {
        summary_id: {
          type: 'string',
          description: 'UUID of the summary',
        },
      },
      required: ['summary_id'],
    },
  },
  {
    name: 'search_summaries',
    description: 'Search summaries by keyword in title or content',
    inputSchema: {
      type: 'object',
      properties: {
        keyword: {
          type: 'string',
          description: 'Keyword to search for in title and content',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results (default: 20)',
          default: 20,
        },
      },
      required: ['keyword'],
    },
  },
  {
    name: 'update_summary',
    description: 'Update an existing summary',
    inputSchema: {
      type: 'object',
      properties: {
        summary_id: {
          type: 'string',
          description: 'UUID of the summary to update',
        },
        title: {
          type: 'string',
          description: 'New title',
        },
        content: {
          type: 'string',
          description: 'New content',
        },
        summary_type: {
          type: 'string',
          enum: ['general', 'project', 'epic', 'story', 'sprint', 'meeting', 'decision', 'technical', 'user_story', 'release_notes'],
          description: 'New summary type',
        },
        tags: {
          type: 'array',
          items: {
            type: 'string',
          },
          description: 'New tags',
        },
        metadata: {
          type: 'object',
          description: 'New metadata',
        },
      },
      required: ['summary_id'],
    },
  },
  {
    name: 'delete_summary',
    description: 'Delete a summary',
    inputSchema: {
      type: 'object',
      properties: {
        summary_id: {
          type: 'string',
          description: 'UUID of the summary to delete',
        },
      },
      required: ['summary_id'],
    },
  },
  {
    name: 'create_status_update',
    description: 'Create a status update/report to track progress, blockers, or achievements',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Title of the status update',
        },
        content: {
          type: 'string',
          description: 'Full content of the status update',
        },
        status_type: {
          type: 'string',
          enum: ['daily', 'weekly', 'sprint', 'project', 'milestone', 'blocker', 'achievement', 'general'],
          description: 'Type of status update',
          default: 'general',
        },
        related_entity_type: {
          type: 'string',
          enum: ['project', 'epic', 'story'],
          description: 'Type of related entity (optional)',
        },
        related_entity_id: {
          type: 'string',
          description: 'UUID of related project, epic, or story (optional)',
        },
        period_start: {
          type: 'string',
          description: 'Start date of reporting period (ISO 8601 format)',
        },
        period_end: {
          type: 'string',
          description: 'End date of reporting period (ISO 8601 format)',
        },
        tags: {
          type: 'array',
          items: {
            type: 'string',
          },
          description: 'Tags for categorizing status updates',
        },
        metadata: {
          type: 'object',
          description: 'Additional metadata',
        },
      },
      required: ['title', 'content'],
    },
  },
  {
    name: 'list_status_updates',
    description: 'List status updates with optional filters',
    inputSchema: {
      type: 'object',
      properties: {
        status_type: {
          type: 'string',
          enum: ['daily', 'weekly', 'sprint', 'project', 'milestone', 'blocker', 'achievement', 'general'],
          description: 'Filter by status type',
        },
        related_entity_id: {
          type: 'string',
          description: 'Filter by specific entity UUID',
        },
        tag: {
          type: 'string',
          description: 'Filter by tag',
        },
        limit: {
          type: 'number',
          description: 'Maximum number to return (default: 50)',
          default: 50,
        },
      },
    },
  },
  {
    name: 'get_status_update',
    description: 'Get a specific status update by ID',
    inputSchema: {
      type: 'object',
      properties: {
        status_update_id: {
          type: 'string',
          description: 'UUID of the status update',
        },
      },
      required: ['status_update_id'],
    },
  },
  {
    name: 'search_status_updates',
    description: 'Search status updates by keyword',
    inputSchema: {
      type: 'object',
      properties: {
        keyword: {
          type: 'string',
          description: 'Keyword to search for',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results (default: 20)',
          default: 20,
        },
      },
      required: ['keyword'],
    },
  },
  {
    name: 'update_status_update',
    description: 'Update an existing status update',
    inputSchema: {
      type: 'object',
      properties: {
        status_update_id: {
          type: 'string',
          description: 'UUID of the status update to update',
        },
        title: {
          type: 'string',
          description: 'New title',
        },
        content: {
          type: 'string',
          description: 'New content',
        },
        status_type: {
          type: 'string',
          enum: ['daily', 'weekly', 'sprint', 'project', 'milestone', 'blocker', 'achievement', 'general'],
          description: 'New status type',
        },
        tags: {
          type: 'array',
          items: {
            type: 'string',
          },
          description: 'New tags',
        },
      },
      required: ['status_update_id'],
    },
  },
  {
    name: 'delete_status_update',
    description: 'Delete a status update',
    inputSchema: {
      type: 'object',
      properties: {
        status_update_id: {
          type: 'string',
          description: 'UUID of the status update to delete',
        },
      },
      required: ['status_update_id'],
    },
  },
  {
    name: 'create_context',
    description: 'Save conversation context, chat summaries, or important knowledge to preserve understanding across sessions',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Title describing the context',
        },
        content: {
          type: 'string',
          description: 'Full context content - conversation summary, decisions made, knowledge learned',
        },
        context_type: {
          type: 'string',
          enum: ['chat_summary', 'conversation', 'decision_log', 'knowledge', 'learning', 'reference'],
          description: 'Type of context being saved',
          default: 'chat_summary',
        },
        related_entity_type: {
          type: 'string',
          enum: ['project', 'epic', 'story'],
          description: 'Type of related entity (optional)',
        },
        related_entity_id: {
          type: 'string',
          description: 'UUID of related project, epic, or story (optional)',
        },
        conversation_date: {
          type: 'string',
          description: 'Date of the conversation (ISO 8601 format)',
        },
        tags: {
          type: 'array',
          items: {
            type: 'string',
          },
          description: 'Tags for categorizing context',
        },
        metadata: {
          type: 'object',
          description: 'Additional metadata like participants, AI model used, etc.',
        },
      },
      required: ['title', 'content'],
    },
  },
  {
    name: 'list_context',
    description: 'List saved context entries with optional filters',
    inputSchema: {
      type: 'object',
      properties: {
        context_type: {
          type: 'string',
          enum: ['chat_summary', 'conversation', 'decision_log', 'knowledge', 'learning', 'reference'],
          description: 'Filter by context type',
        },
        related_entity_id: {
          type: 'string',
          description: 'Filter by specific entity UUID',
        },
        tag: {
          type: 'string',
          description: 'Filter by tag',
        },
        limit: {
          type: 'number',
          description: 'Maximum number to return (default: 50)',
          default: 50,
        },
      },
    },
  },
  {
    name: 'get_context',
    description: 'Get a specific context entry by ID',
    inputSchema: {
      type: 'object',
      properties: {
        context_id: {
          type: 'string',
          description: 'UUID of the context entry',
        },
      },
      required: ['context_id'],
    },
  },
  {
    name: 'search_context',
    description: 'Search context entries by keyword to find relevant conversations or knowledge',
    inputSchema: {
      type: 'object',
      properties: {
        keyword: {
          type: 'string',
          description: 'Keyword to search for',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results (default: 20)',
          default: 20,
        },
      },
      required: ['keyword'],
    },
  },
  {
    name: 'update_context',
    description: 'Update an existing context entry',
    inputSchema: {
      type: 'object',
      properties: {
        context_id: {
          type: 'string',
          description: 'UUID of the context to update',
        },
        title: {
          type: 'string',
          description: 'New title',
        },
        content: {
          type: 'string',
          description: 'New content',
        },
        context_type: {
          type: 'string',
          enum: ['chat_summary', 'conversation', 'decision_log', 'knowledge', 'learning', 'reference'],
          description: 'New context type',
        },
        tags: {
          type: 'array',
          items: {
            type: 'string',
          },
          description: 'New tags',
        },
      },
      required: ['context_id'],
    },
  },
  {
    name: 'delete_context',
    description: 'Delete a context entry',
    inputSchema: {
      type: 'object',
      properties: {
        context_id: {
          type: 'string',
          description: 'UUID of the context to delete',
        },
      },
      required: ['context_id'],
    },
  },
  {
    name: 'create_issue',
    description: 'Create a new issue/bug in a project',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'UUID of the project this issue belongs to',
        },
        title: {
          type: 'string',
          description: 'Title of the issue',
        },
        description: {
          type: 'string',
          description: 'Detailed description of the issue',
        },
        issue_type: {
          type: 'string',
          enum: ['bug', 'defect', 'technical_debt', 'dependency', 'infrastructure', 'security', 'performance', 'documentation'],
          description: 'Type of issue',
          default: 'bug',
        },
        severity: {
          type: 'string',
          enum: ['critical', 'high', 'medium', 'low'],
          description: 'Severity level',
          default: 'medium',
        },
        priority: {
          type: 'string',
          enum: ['urgent', 'high', 'medium', 'low'],
          description: 'Priority level',
          default: 'medium',
        },
        reported_by: {
          type: 'string',
          description: 'Person who reported the issue',
        },
        assigned_to: {
          type: 'string',
          description: 'Person assigned to fix the issue',
        },
        environment: {
          type: 'string',
          description: 'Environment where issue occurred (production, staging, dev)',
        },
        tags: {
          type: 'array',
          items: {
            type: 'string',
          },
          description: 'Tags for categorizing issues',
        },
        metadata: {
          type: 'object',
          description: 'Additional metadata (stack trace, version, etc.)',
        },
      },
      required: ['project_id', 'title'],
    },
  },
  {
    name: 'list_issues',
    description: 'List issues for a project with optional filters',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: {
          type: 'string',
          description: 'UUID of the project to list issues for',
        },
        issue_type: {
          type: 'string',
          enum: ['bug', 'defect', 'technical_debt', 'dependency', 'infrastructure', 'security', 'performance', 'documentation'],
          description: 'Filter by issue type',
        },
        severity: {
          type: 'string',
          enum: ['critical', 'high', 'medium', 'low'],
          description: 'Filter by severity',
        },
        status: {
          type: 'string',
          enum: ['open', 'in_progress', 'resolved', 'closed', 'wont_fix'],
          description: 'Filter by status',
        },
        assigned_to: {
          type: 'string',
          description: 'Filter by assignee',
        },
        tag: {
          type: 'string',
          description: 'Filter by tag',
        },
        limit: {
          type: 'number',
          description: 'Maximum number to return (default: 50)',
          default: 50,
        },
      },
    },
  },
  {
    name: 'get_issue',
    description: 'Get a specific issue by ID',
    inputSchema: {
      type: 'object',
      properties: {
        issue_id: {
          type: 'string',
          description: 'UUID of the issue',
        },
      },
      required: ['issue_id'],
    },
  },
  {
    name: 'search_issues',
    description: 'Search issues by keyword',
    inputSchema: {
      type: 'object',
      properties: {
        keyword: {
          type: 'string',
          description: 'Keyword to search for in title and description',
        },
        project_id: {
          type: 'string',
          description: 'Optional: Limit search to specific project',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results (default: 20)',
          default: 20,
        },
      },
      required: ['keyword'],
    },
  },
  {
    name: 'update_issue',
    description: 'Update an existing issue',
    inputSchema: {
      type: 'object',
      properties: {
        issue_id: {
          type: 'string',
          description: 'UUID of the issue to update',
        },
        title: {
          type: 'string',
          description: 'New title',
        },
        description: {
          type: 'string',
          description: 'New description',
        },
        issue_type: {
          type: 'string',
          enum: ['bug', 'defect', 'technical_debt', 'dependency', 'infrastructure', 'security', 'performance', 'documentation'],
          description: 'New issue type',
        },
        severity: {
          type: 'string',
          enum: ['critical', 'high', 'medium', 'low'],
          description: 'New severity',
        },
        status: {
          type: 'string',
          enum: ['open', 'in_progress', 'resolved', 'closed', 'wont_fix'],
          description: 'New status',
        },
        priority: {
          type: 'string',
          enum: ['urgent', 'high', 'medium', 'low'],
          description: 'New priority',
        },
        assigned_to: {
          type: 'string',
          description: 'New assignee',
        },
        resolved_date: {
          type: 'string',
          description: 'Date issue was resolved (ISO 8601 format)',
        },
        tags: {
          type: 'array',
          items: {
            type: 'string',
          },
          description: 'New tags',
        },
      },
      required: ['issue_id'],
    },
  },
  {
    name: 'delete_issue',
    description: 'Delete an issue',
    inputSchema: {
      type: 'object',
      properties: {
        issue_id: {
          type: 'string',
          description: 'UUID of the issue to delete',
        },
      },
      required: ['issue_id'],
    },
  },
];

// Tool handlers
async function handleCreateProject(args: any) {
  const { name, description = null, status = 'active' } = args;
  const result = await query(
    'INSERT INTO projects (name, description, status) VALUES ($1, $2, $3) RETURNING *',
    [name, description, status]
  );
  return result.rows[0];
}

async function handleListProjects(args: any) {
  const { status } = args;
  let queryText = 'SELECT * FROM projects';
  const params: any[] = [];
  
  if (status) {
    queryText += ' WHERE status = $1';
    params.push(status);
  }
  
  queryText += ' ORDER BY created_at DESC';
  
  const result = await query(queryText, params);
  return result.rows;
}

async function handleGetProject(args: any) {
  const { project_id } = args;
  
  // Get project
  const projectResult = await query('SELECT * FROM projects WHERE id = $1', [project_id]);
  if (projectResult.rows.length === 0) {
    throw new Error('Project not found');
  }
  
  const project = projectResult.rows[0];
  
  // Get epics with stories
  const epicsResult = await query('SELECT * FROM epics WHERE project_id = $1 ORDER BY created_at DESC', [project_id]);
  
  const epicsWithStories = await Promise.all(
    epicsResult.rows.map(async (epic) => {
      const storiesResult = await query('SELECT * FROM stories WHERE epic_id = $1 ORDER BY created_at DESC', [epic.id]);
      return {
        ...epic,
        stories: storiesResult.rows,
      };
    })
  );
  
  return {
    ...project,
    epics: epicsWithStories,
  };
}

async function handleUpdateProject(args: any) {
  const { project_id, name, description, status } = args;
  
  const updates: string[] = [];
  const params: any[] = [];
  let paramCount = 1;
  
  if (name !== undefined) {
    updates.push(`name = $${paramCount++}`);
    params.push(name);
  }
  if (description !== undefined) {
    updates.push(`description = $${paramCount++}`);
    params.push(description);
  }
  if (status !== undefined) {
    updates.push(`status = $${paramCount++}`);
    params.push(status);
  }
  
  if (updates.length === 0) {
    throw new Error('No fields to update');
  }
  
  params.push(project_id);
  const result = await query(
    `UPDATE projects SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    params
  );
  
  if (result.rows.length === 0) {
    throw new Error('Project not found');
  }
  
  return result.rows[0];
}

async function handleDeleteProject(args: any) {
  const { project_id } = args;
  const result = await query('DELETE FROM projects WHERE id = $1 RETURNING *', [project_id]);
  
  if (result.rows.length === 0) {
    throw new Error('Project not found');
  }
  
  return { success: true, deleted_project: result.rows[0] };
}

async function handleCreateEpic(args: any) {
  const { project_id, name, description = null, status = 'idea', priority = 'medium' } = args;
  const result = await query(
    'INSERT INTO epics (project_id, name, description, status, priority) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [project_id, name, description, status, priority]
  );
  return result.rows[0];
}

async function handleListEpics(args: any) {
  const { project_id, status } = args;
  let queryText = 'SELECT * FROM epics WHERE project_id = $1';
  const params: any[] = [project_id];
  
  if (status) {
    queryText += ' AND status = $2';
    params.push(status);
  }
  
  queryText += ' ORDER BY created_at DESC';
  
  const result = await query(queryText, params);
  return result.rows;
}

async function handleGetEpic(args: any) {
  const { epic_id } = args;
  
  // Get epic
  const epicResult = await query('SELECT * FROM epics WHERE id = $1', [epic_id]);
  if (epicResult.rows.length === 0) {
    throw new Error('Epic not found');
  }
  
  const epic = epicResult.rows[0];
  
  // Get stories
  const storiesResult = await query('SELECT * FROM stories WHERE epic_id = $1 ORDER BY created_at DESC', [epic_id]);
  
  return {
    ...epic,
    stories: storiesResult.rows,
  };
}

async function handleUpdateEpic(args: any) {
  const { epic_id, name, description, status, priority } = args;
  
  const updates: string[] = [];
  const params: any[] = [];
  let paramCount = 1;
  
  if (name !== undefined) {
    updates.push(`name = $${paramCount++}`);
    params.push(name);
  }
  if (description !== undefined) {
    updates.push(`description = $${paramCount++}`);
    params.push(description);
  }
  if (status !== undefined) {
    updates.push(`status = $${paramCount++}`);
    params.push(status);
  }
  if (priority !== undefined) {
    updates.push(`priority = $${paramCount++}`);
    params.push(priority);
  }
  
  if (updates.length === 0) {
    throw new Error('No fields to update');
  }
  
  params.push(epic_id);
  const result = await query(
    `UPDATE epics SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    params
  );
  
  if (result.rows.length === 0) {
    throw new Error('Epic not found');
  }
  
  return result.rows[0];
}

async function handleDeleteEpic(args: any) {
  const { epic_id } = args;
  const result = await query('DELETE FROM epics WHERE id = $1 RETURNING *', [epic_id]);
  
  if (result.rows.length === 0) {
    throw new Error('Epic not found');
  }
  
  return { success: true, deleted_epic: result.rows[0] };
}

async function handleCreateStory(args: any) {
  const {
    epic_id,
    title,
    description = null,
    status = 'todo',
    priority = 'medium',
    estimated_hours = null,
    actual_hours = null,
  } = args;
  
  const result = await query(
    'INSERT INTO stories (epic_id, title, description, status, priority, estimated_hours, actual_hours) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
    [epic_id, title, description, status, priority, estimated_hours, actual_hours]
  );
  return result.rows[0];
}

async function handleListStories(args: any) {
  const { epic_id, status } = args;
  let queryText = 'SELECT * FROM stories WHERE epic_id = $1';
  const params: any[] = [epic_id];
  
  if (status) {
    queryText += ' AND status = $2';
    params.push(status);
  }
  
  queryText += ' ORDER BY created_at DESC';
  
  const result = await query(queryText, params);
  return result.rows;
}

async function handleGetStory(args: any) {
  const { story_id } = args;
  const result = await query('SELECT * FROM stories WHERE id = $1', [story_id]);
  
  if (result.rows.length === 0) {
    throw new Error('Story not found');
  }
  
  return result.rows[0];
}

async function handleUpdateStory(args: any) {
  const { story_id, title, description, status, priority, estimated_hours, actual_hours } = args;
  
  const updates: string[] = [];
  const params: any[] = [];
  let paramCount = 1;
  
  if (title !== undefined) {
    updates.push(`title = $${paramCount++}`);
    params.push(title);
  }
  if (description !== undefined) {
    updates.push(`description = $${paramCount++}`);
    params.push(description);
  }
  if (status !== undefined) {
    updates.push(`status = $${paramCount++}`);
    params.push(status);
  }
  if (priority !== undefined) {
    updates.push(`priority = $${paramCount++}`);
    params.push(priority);
  }
  if (estimated_hours !== undefined) {
    updates.push(`estimated_hours = $${paramCount++}`);
    params.push(estimated_hours);
  }
  if (actual_hours !== undefined) {
    updates.push(`actual_hours = $${paramCount++}`);
    params.push(actual_hours);
  }
  
  if (updates.length === 0) {
    throw new Error('No fields to update');
  }
  
  params.push(story_id);
  const result = await query(
    `UPDATE stories SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    params
  );
  
  if (result.rows.length === 0) {
    throw new Error('Story not found');
  }
  
  return result.rows[0];
}

async function handleDeleteStory(args: any) {
  const { story_id } = args;
  const result = await query('DELETE FROM stories WHERE id = $1 RETURNING *', [story_id]);
  
  if (result.rows.length === 0) {
    throw new Error('Story not found');
  }
  
  return { success: true, deleted_story: result.rows[0] };
}

async function handleGetProjectSummary() {
  const result = await query(`
    SELECT 
      p.id,
      p.name,
      p.description,
      p.status,
      p.created_at,
      p.updated_at,
      COUNT(DISTINCT e.id) as epic_count,
      COUNT(DISTINCT s.id) as story_count,
      COUNT(DISTINCT CASE WHEN s.status = 'done' THEN s.id END) as completed_stories,
      SUM(s.estimated_hours) as total_estimated_hours,
      SUM(s.actual_hours) as total_actual_hours
    FROM projects p
    LEFT JOIN epics e ON p.id = e.project_id
    LEFT JOIN stories s ON e.id = s.epic_id
    GROUP BY p.id, p.name, p.description, p.status, p.created_at, p.updated_at
    ORDER BY p.created_at DESC
  `);
  
  return result.rows;
}

async function handleCreateSummary(args: any) {
  const {
    title,
    content,
    summary_type = 'general',
    related_entity_type = null,
    related_entity_id = null,
    tags = null,
    metadata = null,
  } = args;

  const result = await query(
    'INSERT INTO summaries (title, content, summary_type, related_entity_type, related_entity_id, tags, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
    [title, content, summary_type, related_entity_type, related_entity_id, tags, metadata ? JSON.stringify(metadata) : null]
  );
  return result.rows[0];
}

async function handleListSummaries(args: any) {
  const { summary_type, related_entity_type, related_entity_id, tag, limit = 50 } = args;
  
  let queryText = 'SELECT * FROM summaries WHERE 1=1';
  const params: any[] = [];
  let paramCount = 1;

  if (summary_type) {
    queryText += ` AND summary_type = $${paramCount++}`;
    params.push(summary_type);
  }

  if (related_entity_type) {
    queryText += ` AND related_entity_type = $${paramCount++}`;
    params.push(related_entity_type);
  }

  if (related_entity_id) {
    queryText += ` AND related_entity_id = $${paramCount++}`;
    params.push(related_entity_id);
  }

  if (tag) {
    queryText += ` AND $${paramCount++} = ANY(tags)`;
    params.push(tag);
  }

  queryText += ` ORDER BY created_at DESC LIMIT $${paramCount}`;
  params.push(limit);

  const result = await query(queryText, params);
  return result.rows;
}

async function handleGetSummary(args: any) {
  const { summary_id } = args;
  const result = await query('SELECT * FROM summaries WHERE id = $1', [summary_id]);
  
  if (result.rows.length === 0) {
    throw new Error('Summary not found');
  }
  
  return result.rows[0];
}

async function handleSearchSummaries(args: any) {
  const { keyword, limit = 20 } = args;
  
  const result = await query(
    `SELECT * FROM summaries 
     WHERE title ILIKE $1 OR content ILIKE $1 
     ORDER BY created_at DESC 
     LIMIT $2`,
    [`%${keyword}%`, limit]
  );
  
  return result.rows;
}

async function handleUpdateSummary(args: any) {
  const { summary_id, title, content, summary_type, tags, metadata } = args;
  
  const updates: string[] = [];
  const params: any[] = [];
  let paramCount = 1;
  
  if (title !== undefined) {
    updates.push(`title = $${paramCount++}`);
    params.push(title);
  }
  if (content !== undefined) {
    updates.push(`content = $${paramCount++}`);
    params.push(content);
  }
  if (summary_type !== undefined) {
    updates.push(`summary_type = $${paramCount++}`);
    params.push(summary_type);
  }
  if (tags !== undefined) {
    updates.push(`tags = $${paramCount++}`);
    params.push(tags);
  }
  if (metadata !== undefined) {
    updates.push(`metadata = $${paramCount++}`);
    params.push(JSON.stringify(metadata));
  }
  
  if (updates.length === 0) {
    throw new Error('No fields to update');
  }
  
  params.push(summary_id);
  const result = await query(
    `UPDATE summaries SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    params
  );
  
  if (result.rows.length === 0) {
    throw new Error('Summary not found');
  }
  
  return result.rows[0];
}

async function handleDeleteSummary(args: any) {
  const { summary_id } = args;
  const result = await query('DELETE FROM summaries WHERE id = $1 RETURNING *', [summary_id]);
  
  if (result.rows.length === 0) {
    throw new Error('Summary not found');
  }
  
  return { success: true, deleted_summary: result.rows[0] };
}

// Status Update Handlers
async function handleCreateStatusUpdate(args: any): Promise<StatusUpdate> {
  const result = await query(
    `INSERT INTO status_updates (title, content, status_type, related_entity_type, related_entity_id, period_start, period_end, tags, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      args.title,
      args.content,
      args.status_type || 'general',
      args.related_entity_type || null,
      args.related_entity_id || null,
      args.period_start || null,
      args.period_end || null,
      args.tags || [],
      args.metadata || {},
    ]
  );
  return result.rows[0];
}

async function handleListStatusUpdates(args: any): Promise<StatusUpdate[]> {
  let whereClause = '';
  const params: any[] = [];
  let paramCount = 1;

  if (args.status_type) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} status_type = $${paramCount}`;
    params.push(args.status_type);
    paramCount++;
  }

  if (args.related_entity_id) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} related_entity_id = $${paramCount}`;
    params.push(args.related_entity_id);
    paramCount++;
  }

  if (args.tag) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} $${paramCount} = ANY(tags)`;
    params.push(args.tag);
    paramCount++;
  }

  const limit = args.limit || 50;
  const result = await query(
    `SELECT * FROM status_updates${whereClause} ORDER BY created_at DESC LIMIT $${paramCount}`,
    [...params, limit]
  );
  return result.rows;
}

async function handleGetStatusUpdate(args: any): Promise<StatusUpdate> {
  const result = await query('SELECT * FROM status_updates WHERE id = $1', [args.status_update_id]);
  if (result.rows.length === 0) {
    throw new Error(`Status update ${args.status_update_id} not found`);
  }
  return result.rows[0];
}

async function handleSearchStatusUpdates(args: any): Promise<StatusUpdate[]> {
  const limit = args.limit || 20;
  const result = await query(
    `SELECT * FROM status_updates 
     WHERE title ILIKE $1 OR content ILIKE $1 
     ORDER BY created_at DESC LIMIT $2`,
    [`%${args.keyword}%`, limit]
  );
  return result.rows;
}

async function handleUpdateStatusUpdate(args: any): Promise<StatusUpdate> {
  const updates: string[] = [];
  const params: any[] = [];
  let paramCount = 1;

  if (args.title !== undefined) {
    updates.push(`title = $${paramCount}`);
    params.push(args.title);
    paramCount++;
  }

  if (args.content !== undefined) {
    updates.push(`content = $${paramCount}`);
    params.push(args.content);
    paramCount++;
  }

  if (args.status_type !== undefined) {
    updates.push(`status_type = $${paramCount}`);
    params.push(args.status_type);
    paramCount++;
  }

  if (args.tags !== undefined) {
    updates.push(`tags = $${paramCount}`);
    params.push(args.tags);
    paramCount++;
  }

  if (updates.length === 0) {
    throw new Error('No fields to update');
  }

  params.push(args.status_update_id);
  const result = await query(
    `UPDATE status_updates SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    params
  );

  if (result.rows.length === 0) {
    throw new Error(`Status update ${args.status_update_id} not found`);
  }

  return result.rows[0];
}

async function handleDeleteStatusUpdate(args: any): Promise<{ success: boolean; message: string }> {
  const result = await query('DELETE FROM status_updates WHERE id = $1 RETURNING id', [args.status_update_id]);

  if (result.rows.length === 0) {
    throw new Error(`Status update ${args.status_update_id} not found`);
  }

  return {
    success: true,
    message: `Status update ${args.status_update_id} deleted successfully`,
  };
}

// Context Handlers
async function handleCreateContext(args: any): Promise<Context> {
  const result = await query(
    `INSERT INTO context (title, content, context_type, related_entity_type, related_entity_id, conversation_date, tags, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      args.title,
      args.content,
      args.context_type || 'chat_summary',
      args.related_entity_type || null,
      args.related_entity_id || null,
      args.conversation_date || new Date().toISOString(),
      args.tags || [],
      args.metadata || {},
    ]
  );
  return result.rows[0];
}

async function handleListContext(args: any): Promise<Context[]> {
  let whereClause = '';
  const params: any[] = [];
  let paramCount = 1;

  if (args.context_type) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} context_type = $${paramCount}`;
    params.push(args.context_type);
    paramCount++;
  }

  if (args.related_entity_id) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} related_entity_id = $${paramCount}`;
    params.push(args.related_entity_id);
    paramCount++;
  }

  if (args.tag) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} $${paramCount} = ANY(tags)`;
    params.push(args.tag);
    paramCount++;
  }

  const limit = args.limit || 50;
  const result = await query(
    `SELECT * FROM context${whereClause} ORDER BY created_at DESC LIMIT $${paramCount}`,
    [...params, limit]
  );
  return result.rows;
}

async function handleGetContext(args: any): Promise<Context> {
  const result = await query('SELECT * FROM context WHERE id = $1', [args.context_id]);
  if (result.rows.length === 0) {
    throw new Error(`Context ${args.context_id} not found`);
  }
  return result.rows[0];
}

async function handleSearchContext(args: any): Promise<Context[]> {
  const limit = args.limit || 20;
  const result = await query(
    `SELECT * FROM context 
     WHERE title ILIKE $1 OR content ILIKE $1 
     ORDER BY created_at DESC LIMIT $2`,
    [`%${args.keyword}%`, limit]
  );
  return result.rows;
}

async function handleUpdateContext(args: any): Promise<Context> {
  const updates: string[] = [];
  const params: any[] = [];
  let paramCount = 1;

  if (args.title !== undefined) {
    updates.push(`title = $${paramCount}`);
    params.push(args.title);
    paramCount++;
  }

  if (args.content !== undefined) {
    updates.push(`content = $${paramCount}`);
    params.push(args.content);
    paramCount++;
  }

  if (args.context_type !== undefined) {
    updates.push(`context_type = $${paramCount}`);
    params.push(args.context_type);
    paramCount++;
  }

  if (args.tags !== undefined) {
    updates.push(`tags = $${paramCount}`);
    params.push(args.tags);
    paramCount++;
  }

  if (updates.length === 0) {
    throw new Error('No fields to update');
  }

  params.push(args.context_id);
  const result = await query(
    `UPDATE context SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    params
  );

  if (result.rows.length === 0) {
    throw new Error(`Context ${args.context_id} not found`);
  }

  return result.rows[0];
}

async function handleDeleteContext(args: any): Promise<{ success: boolean; message: string }> {
  const result = await query('DELETE FROM context WHERE id = $1 RETURNING id', [args.context_id]);

  if (result.rows.length === 0) {
    throw new Error(`Context ${args.context_id} not found`);
  }

  return {
    success: true,
    message: `Context ${args.context_id} deleted successfully`,
  };
}

// Issue Handlers
async function handleCreateIssue(args: any): Promise<Issue> {
  const result = await query(
    `INSERT INTO issues (project_id, title, description, issue_type, severity, status, priority, reported_by, assigned_to, environment, tags, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING *`,
    [
      args.project_id,
      args.title,
      args.description || null,
      args.issue_type || 'bug',
      args.severity || 'medium',
      'open',
      args.priority || 'medium',
      args.reported_by || null,
      args.assigned_to || null,
      args.environment || null,
      args.tags || [],
      args.metadata || {},
    ]
  );
  return result.rows[0];
}

async function handleListIssues(args: any): Promise<Issue[]> {
  let whereClause = '';
  const params: any[] = [];
  let paramCount = 1;

  if (args.project_id) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} project_id = $${paramCount}`;
    params.push(args.project_id);
    paramCount++;
  }

  if (args.issue_type) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} issue_type = $${paramCount}`;
    params.push(args.issue_type);
    paramCount++;
  }

  if (args.severity) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} severity = $${paramCount}`;
    params.push(args.severity);
    paramCount++;
  }

  if (args.status) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} status = $${paramCount}`;
    params.push(args.status);
    paramCount++;
  }

  if (args.assigned_to) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} assigned_to = $${paramCount}`;
    params.push(args.assigned_to);
    paramCount++;
  }

  if (args.tag) {
    whereClause += `${whereClause ? ' AND' : ' WHERE'} $${paramCount} = ANY(tags)`;
    params.push(args.tag);
    paramCount++;
  }

  const limit = args.limit || 50;
  const result = await query(
    `SELECT * FROM issues${whereClause} ORDER BY severity DESC, created_at DESC LIMIT $${paramCount}`,
    [...params, limit]
  );
  return result.rows;
}

async function handleGetIssue(args: any): Promise<Issue> {
  const result = await query('SELECT * FROM issues WHERE id = $1', [args.issue_id]);
  if (result.rows.length === 0) {
    throw new Error(`Issue ${args.issue_id} not found`);
  }
  return result.rows[0];
}

async function handleSearchIssues(args: any): Promise<Issue[]> {
  const limit = args.limit || 20;
  let whereClause = 'WHERE title ILIKE $1 OR description ILIKE $1';
  const params: any[] = [`%${args.keyword}%`];
  
  if (args.project_id) {
    whereClause += ' AND project_id = $2';
    params.push(args.project_id);
  }
  
  const result = await query(
    `SELECT * FROM issues ${whereClause} ORDER BY severity DESC, created_at DESC LIMIT $${params.length + 1}`,
    [...params, limit]
  );
  return result.rows;
}

async function handleUpdateIssue(args: any): Promise<Issue> {
  const updates: string[] = [];
  const params: any[] = [];
  let paramCount = 1;

  if (args.title !== undefined) {
    updates.push(`title = $${paramCount}`);
    params.push(args.title);
    paramCount++;
  }

  if (args.description !== undefined) {
    updates.push(`description = $${paramCount}`);
    params.push(args.description);
    paramCount++;
  }

  if (args.issue_type !== undefined) {
    updates.push(`issue_type = $${paramCount}`);
    params.push(args.issue_type);
    paramCount++;
  }

  if (args.severity !== undefined) {
    updates.push(`severity = $${paramCount}`);
    params.push(args.severity);
    paramCount++;
  }

  if (args.status !== undefined) {
    updates.push(`status = $${paramCount}`);
    params.push(args.status);
    paramCount++;
  }

  if (args.priority !== undefined) {
    updates.push(`priority = $${paramCount}`);
    params.push(args.priority);
    paramCount++;
  }

  if (args.assigned_to !== undefined) {
    updates.push(`assigned_to = $${paramCount}`);
    params.push(args.assigned_to);
    paramCount++;
  }

  if (args.resolved_date !== undefined) {
    updates.push(`resolved_date = $${paramCount}`);
    params.push(args.resolved_date);
    paramCount++;
  }

  if (args.tags !== undefined) {
    updates.push(`tags = $${paramCount}`);
    params.push(args.tags);
    paramCount++;
  }

  if (updates.length === 0) {
    throw new Error('No fields to update');
  }

  params.push(args.issue_id);
  const result = await query(
    `UPDATE issues SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    params
  );

  if (result.rows.length === 0) {
    throw new Error(`Issue ${args.issue_id} not found`);
  }

  return result.rows[0];
}

async function handleDeleteIssue(args: any): Promise<{ success: boolean; message: string }> {
  const result = await query('DELETE FROM issues WHERE id = $1 RETURNING id', [args.issue_id]);

  if (result.rows.length === 0) {
    throw new Error(`Issue ${args.issue_id} not found`);
  }

  return {
    success: true,
    message: `Issue ${args.issue_id} deleted successfully`,
  };
}

// Main server setup
const server = new Server(
  {
    name: 'project-tracker',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle list_tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Handle call_tool request
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: args } = request.params;

    let result;
    switch (name) {
      case 'create_project':
        result = await handleCreateProject(args);
        break;
      case 'list_projects':
        result = await handleListProjects(args);
        break;
      case 'get_project':
        result = await handleGetProject(args);
        break;
      case 'update_project':
        result = await handleUpdateProject(args);
        break;
      case 'delete_project':
        result = await handleDeleteProject(args);
        break;
      case 'create_epic':
        result = await handleCreateEpic(args);
        break;
      case 'list_epics':
        result = await handleListEpics(args);
        break;
      case 'get_epic':
        result = await handleGetEpic(args);
        break;
      case 'update_epic':
        result = await handleUpdateEpic(args);
        break;
      case 'delete_epic':
        result = await handleDeleteEpic(args);
        break;
      case 'create_story':
        result = await handleCreateStory(args);
        break;
      case 'list_stories':
        result = await handleListStories(args);
        break;
      case 'get_story':
        result = await handleGetStory(args);
        break;
      case 'update_story':
        result = await handleUpdateStory(args);
        break;
      case 'delete_story':
        result = await handleDeleteStory(args);
        break;
      case 'get_project_summary':
        result = await handleGetProjectSummary();
        break;
      case 'create_summary':
        result = await handleCreateSummary(args);
        break;
      case 'list_summaries':
        result = await handleListSummaries(args);
        break;
      case 'get_summary':
        result = await handleGetSummary(args);
        break;
      case 'search_summaries':
        result = await handleSearchSummaries(args);
        break;
      case 'update_summary':
        result = await handleUpdateSummary(args);
        break;
      case 'delete_summary':
        result = await handleDeleteSummary(args);
        break;
      
      // Status Update handlers
      case 'create_status_update':
        result = await handleCreateStatusUpdate(args);
        break;
      case 'list_status_updates':
        result = await handleListStatusUpdates(args);
        break;
      case 'get_status_update':
        result = await handleGetStatusUpdate(args);
        break;
      case 'search_status_updates':
        result = await handleSearchStatusUpdates(args);
        break;
      case 'update_status_update':
        result = await handleUpdateStatusUpdate(args);
        break;
      case 'delete_status_update':
        result = await handleDeleteStatusUpdate(args);
        break;
      
      // Context handlers
      case 'create_context':
        result = await handleCreateContext(args);
        break;
      case 'list_context':
        result = await handleListContext(args);
        break;
      case 'get_context':
        result = await handleGetContext(args);
        break;
      case 'search_context':
        result = await handleSearchContext(args);
        break;
      case 'update_context':
        result = await handleUpdateContext(args);
        break;
      case 'delete_context':
        result = await handleDeleteContext(args);
        break;
      
      // Issue handlers
      case 'create_issue':
        result = await handleCreateIssue(args);
        break;
      case 'list_issues':
        result = await handleListIssues(args);
        break;
      case 'get_issue':
        result = await handleGetIssue(args);
        break;
      case 'search_issues':
        result = await handleSearchIssues(args);
        break;
      case 'update_issue':
        result = await handleUpdateIssue(args);
        break;
      case 'delete_issue':
        result = await handleDeleteIssue(args);
        break;
      
      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Project Tracker MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

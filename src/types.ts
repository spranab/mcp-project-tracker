export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: 'active' | 'on_hold' | 'completed' | 'archived';
  created_at: Date;
  updated_at: Date;
}

export interface Epic {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  status: 'idea' | 'planned' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  created_at: Date;
  updated_at: Date;
}

export interface Story {
  id: string;
  epic_id: string;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'review' | 'done' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'critical';
  estimated_hours: number | null;
  actual_hours: number | null;
  created_at: Date;
  updated_at: Date;
}

export interface Summary {
  id: string;
  title: string;
  content: string;
  summary_type: 'general' | 'project' | 'epic' | 'story' | 'sprint' | 'meeting' | 'decision' | 'technical' | 'user_story' | 'release_notes';
  related_entity_type: 'project' | 'epic' | 'story' | null;
  related_entity_id: string | null;
  tags: string[] | null;
  metadata: Record<string, any> | null;
  created_at: Date;
  updated_at: Date;
}

export interface StatusUpdate {
  id: string;
  title: string;
  content: string;
  status_type: 'daily' | 'weekly' | 'sprint' | 'project' | 'milestone' | 'blocker' | 'achievement' | 'general';
  related_entity_type: 'project' | 'epic' | 'story' | null;
  related_entity_id: string | null;
  period_start: Date | null;
  period_end: Date | null;
  tags: string[] | null;
  metadata: Record<string, any> | null;
  created_at: Date;
  updated_at: Date;
}

export interface Context {
  id: string;
  title: string;
  content: string;
  context_type: 'chat_summary' | 'conversation' | 'decision_log' | 'knowledge' | 'learning' | 'reference';
  related_entity_type: 'project' | 'epic' | 'story' | null;
  related_entity_id: string | null;
  conversation_date: Date | null;
  tags: string[] | null;
  metadata: Record<string, any> | null;
  created_at: Date;
  updated_at: Date;
}

export interface Issue {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  issue_type: 'bug' | 'defect' | 'technical_debt' | 'dependency' | 'infrastructure' | 'security' | 'performance' | 'documentation';
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'in_progress' | 'resolved' | 'closed' | 'wont_fix';
  priority: 'urgent' | 'high' | 'medium' | 'low';
  reported_by: string | null;
  assigned_to: string | null;
  reported_date: Date;
  resolved_date: Date | null;
  environment: string | null;
  tags: string[] | null;
  metadata: Record<string, any> | null;
  created_at: Date;
  updated_at: Date;
}

export interface ProjectWithDetails extends Project {
  epics: (Epic & { stories: Story[] })[];
}

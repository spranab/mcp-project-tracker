import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Create database connection pool
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test connection
pool.on('connect', () => {
  console.error('Database connected');
});

pool.on('error', (err) => {
  console.error('Unexpected database error:', err);
});

// Helper function to execute queries
export async function query(text: string, params?: any[]) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.error('Executed query', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Query error:', error);
    throw error;
  }
}

// Database schema creation
export async function createSchema() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create projects table
    await client.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'on_hold', 'completed', 'archived')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create epics table
    await client.query(`
      CREATE TABLE IF NOT EXISTS epics (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'idea' CHECK (status IN ('idea', 'planned', 'in_progress', 'completed', 'cancelled')),
        priority VARCHAR(50) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create stories table
    await client.query(`
      CREATE TABLE IF NOT EXISTS stories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        epic_id UUID NOT NULL REFERENCES epics(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'review', 'done', 'blocked')),
        priority VARCHAR(50) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
        estimated_hours INTEGER,
        actual_hours INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_epics_project_id ON epics(project_id);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_stories_epic_id ON stories(epic_id);
    `);

    // Create updated_at trigger function
    await client.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);

    // Create triggers for updated_at
    await client.query(`
      DROP TRIGGER IF EXISTS update_projects_updated_at ON projects;
      CREATE TRIGGER update_projects_updated_at
        BEFORE UPDATE ON projects
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS update_epics_updated_at ON epics;
      CREATE TRIGGER update_epics_updated_at
        BEFORE UPDATE ON epics
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    await client.query(`
      DROP TRIGGER IF EXISTS update_stories_updated_at ON stories;
      CREATE TRIGGER update_stories_updated_at
        BEFORE UPDATE ON stories
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    // Create summaries table
    await client.query(`
      CREATE TABLE IF NOT EXISTS summaries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title VARCHAR(500) NOT NULL,
        content TEXT NOT NULL,
        summary_type VARCHAR(100) DEFAULT 'general' CHECK (summary_type IN ('general', 'project', 'epic', 'story', 'sprint', 'meeting', 'decision', 'technical', 'user_story', 'release_notes')),
        related_entity_type VARCHAR(50) CHECK (related_entity_type IN ('project', 'epic', 'story')),
        related_entity_id UUID,
        tags TEXT[],
        metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes for summaries
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_summaries_type ON summaries(summary_type);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_summaries_entity ON summaries(related_entity_type, related_entity_id);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_summaries_created ON summaries(created_at DESC);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_summaries_tags ON summaries USING GIN(tags);
    `);

    // Create trigger for summaries
    await client.query(`
      DROP TRIGGER IF EXISTS update_summaries_updated_at ON summaries;
      CREATE TRIGGER update_summaries_updated_at
        BEFORE UPDATE ON summaries
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    // Create status_updates table
    await client.query(`
      CREATE TABLE IF NOT EXISTS status_updates (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title VARCHAR(500) NOT NULL,
        content TEXT NOT NULL,
        status_type VARCHAR(100) DEFAULT 'general' CHECK (status_type IN ('daily', 'weekly', 'sprint', 'project', 'milestone', 'blocker', 'achievement', 'general')),
        related_entity_type VARCHAR(50) CHECK (related_entity_type IN ('project', 'epic', 'story')),
        related_entity_id UUID,
        period_start TIMESTAMP,
        period_end TIMESTAMP,
        tags TEXT[],
        metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes for status_updates
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_status_updates_type ON status_updates(status_type);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_status_updates_entity ON status_updates(related_entity_type, related_entity_id);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_status_updates_created ON status_updates(created_at DESC);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_status_updates_period ON status_updates(period_start, period_end);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_status_updates_tags ON status_updates USING GIN(tags);
    `);

    // Create trigger for status_updates
    await client.query(`
      DROP TRIGGER IF EXISTS update_status_updates_updated_at ON status_updates;
      CREATE TRIGGER update_status_updates_updated_at
        BEFORE UPDATE ON status_updates
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    // Create context table
    await client.query(`
      CREATE TABLE IF NOT EXISTS context (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title VARCHAR(500) NOT NULL,
        content TEXT NOT NULL,
        context_type VARCHAR(100) DEFAULT 'chat_summary' CHECK (context_type IN ('chat_summary', 'conversation', 'decision_log', 'knowledge', 'learning', 'reference')),
        related_entity_type VARCHAR(50) CHECK (related_entity_type IN ('project', 'epic', 'story')),
        related_entity_id UUID,
        conversation_date TIMESTAMP,
        tags TEXT[],
        metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes for context
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_context_type ON context(context_type);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_context_entity ON context(related_entity_type, related_entity_id);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_context_created ON context(created_at DESC);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_context_conversation_date ON context(conversation_date DESC);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_context_tags ON context USING GIN(tags);
    `);

    // Create trigger for context
    await client.query(`
      DROP TRIGGER IF EXISTS update_context_updated_at ON context;
      CREATE TRIGGER update_context_updated_at
        BEFORE UPDATE ON context
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    // Create issues table
    await client.query(`
      CREATE TABLE IF NOT EXISTS issues (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        title VARCHAR(500) NOT NULL,
        description TEXT,
        issue_type VARCHAR(50) DEFAULT 'bug' CHECK (issue_type IN ('bug', 'defect', 'technical_debt', 'dependency', 'infrastructure', 'security', 'performance', 'documentation')),
        severity VARCHAR(50) DEFAULT 'medium' CHECK (severity IN ('critical', 'high', 'medium', 'low')),
        status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed', 'wont_fix')),
        priority VARCHAR(50) DEFAULT 'medium' CHECK (priority IN ('urgent', 'high', 'medium', 'low')),
        reported_by VARCHAR(255),
        assigned_to VARCHAR(255),
        reported_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        resolved_date TIMESTAMP,
        environment VARCHAR(100),
        tags TEXT[],
        metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes for issues
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_issues_project ON issues(project_id);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_issues_type ON issues(issue_type);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_issues_severity ON issues(severity);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_issues_assigned ON issues(assigned_to);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_issues_created ON issues(created_at DESC);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_issues_tags ON issues USING GIN(tags);
    `);

    // Create trigger for issues
    await client.query(`
      DROP TRIGGER IF EXISTS update_issues_updated_at ON issues;
      CREATE TRIGGER update_issues_updated_at
        BEFORE UPDATE ON issues
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    await client.query('COMMIT');
    console.error('Database schema created successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating schema:', error);
    throw error;
  } finally {
    client.release();
  }
}

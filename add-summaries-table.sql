-- Add summaries table to track AI-generated summaries
-- Run this script after the main schema is set up

-- Create summaries table
CREATE TABLE IF NOT EXISTS summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  content TEXT NOT NULL,
  summary_type VARCHAR(100) DEFAULT 'general' CHECK (summary_type IN ('general', 'project', 'epic', 'story', 'sprint', 'meeting', 'decision', 'technical', 'user_story', 'release_notes')),
  related_entity_type VARCHAR(50) CHECK (related_entity_type IN ('project', 'epic', 'story')),
  related_entity_id UUID,
  tags TEXT[], -- Array of tags for easy filtering
  metadata JSONB, -- Flexible field for additional data
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_summaries_type ON summaries(summary_type);
CREATE INDEX IF NOT EXISTS idx_summaries_entity ON summaries(related_entity_type, related_entity_id);
CREATE INDEX IF NOT EXISTS idx_summaries_created ON summaries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_summaries_tags ON summaries USING GIN(tags);

-- Add trigger for updated_at
DROP TRIGGER IF EXISTS update_summaries_updated_at ON summaries;
CREATE TRIGGER update_summaries_updated_at
  BEFORE UPDATE ON summaries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add foreign key constraints (optional - allows summaries without entities)
ALTER TABLE summaries DROP CONSTRAINT IF EXISTS fk_summaries_project;
ALTER TABLE summaries ADD CONSTRAINT fk_summaries_project
  FOREIGN KEY (related_entity_id) 
  REFERENCES projects(id) 
  ON DELETE CASCADE
  DEFERRABLE INITIALLY DEFERRED;

-- Note: Since related_entity_id can refer to different tables,
-- we'll handle referential integrity at the application level
-- The constraint above is optional and only enforces project references

-- Verify table was created
SELECT 'Summaries table created successfully!' as status;

SELECT table_name, column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'summaries'
ORDER BY ordinal_position;

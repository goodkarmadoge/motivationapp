-- Daily goal notes (resets each day to blank slate)
CREATE TABLE IF NOT EXISTS goal_notes_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_id TEXT NOT NULL,
  log_date DATE NOT NULL,
  note_text TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, goal_id, log_date)
);

ALTER TABLE goal_notes_daily ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own daily goal notes"
  ON goal_notes_daily
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION update_goal_notes_daily_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER goal_notes_daily_updated_at
  BEFORE UPDATE ON goal_notes_daily
  FOR EACH ROW EXECUTE FUNCTION update_goal_notes_daily_updated_at();

-- Richer AI insight fields
ALTER TABLE ai_insights
  ADD COLUMN IF NOT EXISTS insight_headline TEXT,
  ADD COLUMN IF NOT EXISTS insight_findings JSONB,
  ADD COLUMN IF NOT EXISTS text_analysis TEXT;

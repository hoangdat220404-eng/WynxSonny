-- Add birthday change tracking column
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS birthday_changes_count INTEGER DEFAULT 0;
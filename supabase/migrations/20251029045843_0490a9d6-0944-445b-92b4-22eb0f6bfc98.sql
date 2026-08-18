-- Add is_anonymous column to feedback table
ALTER TABLE public.feedback 
ADD COLUMN is_anonymous BOOLEAN NOT NULL DEFAULT false;
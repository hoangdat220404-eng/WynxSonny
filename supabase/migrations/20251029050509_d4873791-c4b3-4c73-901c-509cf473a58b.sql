-- Drop existing restrictive SELECT policy for feedback
DROP POLICY IF EXISTS "Users can view their own feedback" ON public.feedback;

-- Create new policy allowing anyone to view all feedback
CREATE POLICY "Anyone can view feedback" 
ON public.feedback 
FOR SELECT 
USING (true);

-- Ensure other policies remain (users can only modify their own feedback)
-- The existing INSERT, UPDATE, DELETE policies already restrict to auth.uid() = user_id
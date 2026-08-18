-- Create feedback table
CREATE TABLE public.feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- RLS Policies for feedback
CREATE POLICY "Users can view their own feedback"
  ON public.feedback
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own feedback"
  ON public.feedback
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own feedback"
  ON public.feedback
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own feedback"
  ON public.feedback
  FOR DELETE
  USING (auth.uid() = user_id);

-- Create storage bucket for feedback photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('feedback-photos', 'feedback-photos', true);

-- Storage policies for feedback photos
CREATE POLICY "Users can upload their own feedback photos"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'feedback-photos' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Anyone can view feedback photos"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'feedback-photos');

CREATE POLICY "Users can update their own feedback photos"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'feedback-photos' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own feedback photos"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'feedback-photos' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
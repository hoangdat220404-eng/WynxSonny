-- Create site_images table for managing website images
CREATE TABLE public.site_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  image_key TEXT NOT NULL UNIQUE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.site_images ENABLE ROW LEVEL SECURITY;

-- Anyone can view site images
CREATE POLICY "Anyone can view site images"
ON public.site_images
FOR SELECT
USING (true);

-- Only admins can insert site images
CREATE POLICY "Admins can insert site images"
ON public.site_images
FOR INSERT
WITH CHECK (is_admin(auth.uid()));

-- Only admins can update site images
CREATE POLICY "Admins can update site images"
ON public.site_images
FOR UPDATE
USING (is_admin(auth.uid()));

-- Only admins can delete site images
CREATE POLICY "Admins can delete site images"
ON public.site_images
FOR DELETE
USING (is_admin(auth.uid()));

-- Create trigger for updated_at
CREATE TRIGGER update_site_images_updated_at
BEFORE UPDATE ON public.site_images
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default images
INSERT INTO public.site_images (image_key, image_url, alt_text, description) VALUES
('hero_home', '', 'Wynx Sonny Angels Collection', 'Main hero image on homepage'),
('about_workspace', '', 'Wynx Workspace', 'Workspace image on about page')
ON CONFLICT (image_key) DO NOTHING;
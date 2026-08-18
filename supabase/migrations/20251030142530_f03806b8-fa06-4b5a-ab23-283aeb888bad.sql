-- Add best_seller column to products table
ALTER TABLE public.products
ADD COLUMN is_best_seller boolean NOT NULL DEFAULT false;

-- Add RLS policy for admins to delete any feedback
CREATE POLICY "Admins can delete any feedback"
ON public.feedback
FOR DELETE
USING (is_admin(auth.uid()));
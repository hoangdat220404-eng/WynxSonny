-- Drop the existing check constraint
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_check;

-- Add updated check constraint that includes 'popmart'
ALTER TABLE public.products ADD CONSTRAINT products_category_check 
CHECK (category IN ('original', 'custom', 'opened', 'popmart'));
-- Add 'opened' as a valid category option for products
-- First, check if there's a check constraint on the category column and update it
DO $$ 
BEGIN
  -- Drop existing constraint if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage 
    WHERE table_name = 'products' AND column_name = 'category'
  ) THEN
    ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_check;
  END IF;
END $$;

-- Add new check constraint with 'opened' category
ALTER TABLE public.products 
ADD CONSTRAINT products_category_check 
CHECK (category IN ('original', 'custom', 'opened'));
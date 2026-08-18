-- Change products image column to support multiple images
ALTER TABLE public.products 
ALTER COLUMN image TYPE text[] USING CASE 
  WHEN image IS NULL THEN NULL 
  WHEN image = '' THEN NULL 
  ELSE ARRAY[image] 
END;

-- Update the column comment
COMMENT ON COLUMN public.products.image IS 'Array of image URLs for the product';
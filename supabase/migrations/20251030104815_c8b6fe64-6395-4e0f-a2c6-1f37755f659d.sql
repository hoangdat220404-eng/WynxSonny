-- Add image column to product_variants table to store variant-specific images
ALTER TABLE public.product_variants
ADD COLUMN image text;

COMMENT ON COLUMN public.product_variants.image IS 'URL of the image for this specific variant (especially useful for design variants)';
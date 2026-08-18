-- Add variant_name column to product_variants table to store design names
ALTER TABLE public.product_variants 
ADD COLUMN variant_name TEXT;
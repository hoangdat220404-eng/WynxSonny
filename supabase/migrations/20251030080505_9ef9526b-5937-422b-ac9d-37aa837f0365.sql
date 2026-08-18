-- Remove the variant_type check constraint to allow custom design names
ALTER TABLE public.product_variants 
DROP CONSTRAINT IF EXISTS product_variants_variant_type_check;

-- We no longer need a constraint since design variants can have any custom name
-- The application logic will handle validation
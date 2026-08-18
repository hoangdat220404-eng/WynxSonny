-- Remove color variants that were added
DELETE FROM public.product_variants 
WHERE variant_type IN ('Pink', 'Blue', 'Purple', 'Yellow', 'Green', 'Lavender');

-- Update the variant_type constraint to include 'design'
ALTER TABLE public.product_variants 
DROP CONSTRAINT IF EXISTS product_variants_variant_type_check;

ALTER TABLE public.product_variants 
ADD CONSTRAINT product_variants_variant_type_check 
CHECK (variant_type IN ('blind_box', 'full_sealed_case', 'full_unsealed_case', 'pre_order', 'ready_to_ship', 'design'));

-- Add ready_to_ship and pre_order variants for Milky Cow (if they don't exist)
INSERT INTO public.product_variants (product_id, variant_type, price, stock_quantity, is_available)
VALUES 
  ('cus-milky-cow', 'ready_to_ship', 42, 2, true),
  ('cus-milky-cow', 'pre_order', 42, 10, true)
ON CONFLICT DO NOTHING;
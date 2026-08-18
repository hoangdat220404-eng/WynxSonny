-- Step 1: Drop the existing check constraint
ALTER TABLE public.product_variants DROP CONSTRAINT IF EXISTS product_variants_variant_type_check;

-- Step 2: Update existing full_case variants to full_sealed_case
UPDATE public.product_variants 
SET variant_type = 'full_sealed_case', updated_at = now()
WHERE variant_type = 'full_case';

-- Step 3: Add new check constraint (without validating existing rows initially)
ALTER TABLE public.product_variants 
ADD CONSTRAINT product_variants_variant_type_check 
CHECK (variant_type IN ('blind_box', 'full_sealed_case', 'full_unsealed_case', 'ready_to_ship', 'pre_order')) NOT VALID;

-- Step 4: Validate the constraint (now that data is updated)
ALTER TABLE public.product_variants VALIDATE CONSTRAINT product_variants_variant_type_check;

-- Step 5: Add full_unsealed_case variant for orig-animal-v1
INSERT INTO public.product_variants (product_id, variant_type, price, stock_quantity, is_available)
VALUES ('orig-animal-v1', 'full_unsealed_case', 159.99, 5, true)
ON CONFLICT (product_id, variant_type) DO NOTHING;

-- Step 6: Add full_unsealed_case variant for orig-animal-v2
INSERT INTO public.product_variants (product_id, variant_type, price, stock_quantity, is_available)
VALUES ('orig-animal-v2', 'full_unsealed_case', 159.99, 5, true)
ON CONFLICT (product_id, variant_type) DO NOTHING;

-- Step 7: Create a Customized Sonny Angels product
INSERT INTO public.products (id, name, category, price, stock_quantity, is_available, description)
VALUES ('custom-sonny-angels', 'Customized Sonny Angels', 'custom', 19.99, 20, true, 'Create your own unique Sonny Angel with custom designs and colors.')
ON CONFLICT (id) DO NOTHING;

-- Step 8: Add ready_to_ship variant for Customized Sonny Angels
INSERT INTO public.product_variants (product_id, variant_type, price, stock_quantity, is_available)
VALUES ('custom-sonny-angels', 'ready_to_ship', 19.99, 10, true)
ON CONFLICT (product_id, variant_type) DO NOTHING;

-- Step 9: Add pre_order variant for Customized Sonny Angels
INSERT INTO public.product_variants (product_id, variant_type, price, stock_quantity, is_available)
VALUES ('custom-sonny-angels', 'pre_order', 19.99, 50, true)
ON CONFLICT (product_id, variant_type) DO NOTHING;
-- Add is_visible column to products table to control public visibility
ALTER TABLE public.products
ADD COLUMN is_visible boolean NOT NULL DEFAULT true;

-- Add index for better query performance
CREATE INDEX idx_products_is_visible ON public.products(is_visible);
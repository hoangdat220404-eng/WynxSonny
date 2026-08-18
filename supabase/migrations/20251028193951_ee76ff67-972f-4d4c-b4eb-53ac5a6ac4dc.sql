-- Create product_variants table to manage blind box and full case options
CREATE TABLE public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_type TEXT NOT NULL CHECK (variant_type IN ('blind_box', 'full_case')),
  price NUMERIC NOT NULL,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(product_id, variant_type)
);

-- Enable RLS
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

-- Anyone can view available variants
CREATE POLICY "Anyone can view product variants"
ON public.product_variants
FOR SELECT
USING (true);

-- Only admins can insert variants
CREATE POLICY "Admins can insert product variants"
ON public.product_variants
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin(auth.uid()));

-- Only admins can update variants
CREATE POLICY "Admins can update product variants"
ON public.product_variants
FOR UPDATE
TO authenticated
USING (public.is_admin(auth.uid()));

-- Only admins can delete variants
CREATE POLICY "Admins can delete product variants"
ON public.product_variants
FOR DELETE
TO authenticated
USING (public.is_admin(auth.uid()));

-- Add trigger for updated_at
CREATE TRIGGER update_product_variants_updated_at
BEFORE UPDATE ON public.product_variants
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
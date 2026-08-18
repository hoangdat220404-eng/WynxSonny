-- Add minimum_spend column to vouchers table
ALTER TABLE public.vouchers 
ADD COLUMN minimum_spend numeric DEFAULT 0;
-- Add tracking_number column to orders table
ALTER TABLE public.orders
ADD COLUMN tracking_number TEXT,
ADD COLUMN tracking_url TEXT;

-- Update status enum to include shipped
COMMENT ON COLUMN public.orders.status IS 'Order status: pending, processing, shipped, completed, cancelled';
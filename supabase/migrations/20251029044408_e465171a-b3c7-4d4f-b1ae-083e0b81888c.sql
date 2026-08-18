-- Add email and phone to orders table for international shipping
ALTER TABLE public.orders
ADD COLUMN shipping_email TEXT,
ADD COLUMN shipping_phone TEXT;
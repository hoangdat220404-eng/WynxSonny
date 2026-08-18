-- Add shipping information to profiles table
ALTER TABLE public.profiles
ADD COLUMN default_shipping_address TEXT,
ADD COLUMN default_shipping_city TEXT,
ADD COLUMN default_shipping_state TEXT,
ADD COLUMN default_shipping_zip TEXT,
ADD COLUMN default_shipping_country TEXT,
ADD COLUMN default_shipping_email TEXT,
ADD COLUMN default_shipping_phone TEXT;
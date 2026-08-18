-- Create table to track voucher usage per user
CREATE TABLE IF NOT EXISTS public.voucher_usage (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  voucher_id uuid NOT NULL REFERENCES public.vouchers(id) ON DELETE CASCADE,
  used_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, voucher_id)
);

-- Enable RLS
ALTER TABLE public.voucher_usage ENABLE ROW LEVEL SECURITY;

-- Users can view their own voucher usage
CREATE POLICY "Users can view their own voucher usage" 
ON public.voucher_usage 
FOR SELECT 
USING (auth.uid() = user_id);

-- Users can insert their own voucher usage
CREATE POLICY "Users can insert their own voucher usage" 
ON public.voucher_usage 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create index for faster lookups
CREATE INDEX idx_voucher_usage_user_voucher ON public.voucher_usage(user_id, voucher_id);
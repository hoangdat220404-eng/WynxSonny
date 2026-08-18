-- Create vouchers table
CREATE TABLE public.vouchers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  code TEXT NOT NULL UNIQUE,
  discount_percentage INTEGER NOT NULL,
  voucher_type TEXT NOT NULL,
  is_used BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;

-- RLS Policies for vouchers
CREATE POLICY "Users can view their own vouchers"
ON public.vouchers
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own vouchers"
ON public.vouchers
FOR UPDATE
USING (auth.uid() = user_id);

-- Create function to generate birthday vouchers
CREATE OR REPLACE FUNCTION public.generate_birthday_vouchers()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  profile_record RECORD;
  voucher_code TEXT;
  current_month INTEGER;
  current_year INTEGER;
BEGIN
  current_month := EXTRACT(MONTH FROM CURRENT_DATE);
  current_year := EXTRACT(YEAR FROM CURRENT_DATE);
  
  -- Loop through profiles with birthdays this month
  FOR profile_record IN
    SELECT user_id, first_name, birthday
    FROM public.profiles
    WHERE EXTRACT(MONTH FROM birthday) = current_month
      AND birthday IS NOT NULL
  LOOP
    -- Generate unique voucher code
    voucher_code := 'BDAY' || current_year || '-' || UPPER(SUBSTRING(MD5(profile_record.user_id::TEXT || current_year::TEXT), 1, 8));
    
    -- Check if voucher already exists for this user this year
    IF NOT EXISTS (
      SELECT 1 FROM public.vouchers
      WHERE user_id = profile_record.user_id
        AND voucher_type = 'birthday'
        AND EXTRACT(YEAR FROM created_at) = current_year
        AND EXTRACT(MONTH FROM created_at) = current_month
    ) THEN
      -- Insert birthday voucher
      INSERT INTO public.vouchers (
        user_id,
        code,
        discount_percentage,
        voucher_type,
        expires_at
      ) VALUES (
        profile_record.user_id,
        voucher_code,
        10,
        'birthday',
        (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day')::TIMESTAMP WITH TIME ZONE
      );
    END IF;
  END LOOP;
END;
$$;

-- Create trigger to automatically generate voucher when profile is created with birthday in current month
CREATE OR REPLACE FUNCTION public.check_birthday_voucher()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  voucher_code TEXT;
  current_month INTEGER;
  current_year INTEGER;
BEGIN
  IF NEW.birthday IS NOT NULL THEN
    current_month := EXTRACT(MONTH FROM CURRENT_DATE);
    current_year := EXTRACT(YEAR FROM CURRENT_DATE);
    
    -- If birthday is this month, generate voucher
    IF EXTRACT(MONTH FROM NEW.birthday) = current_month THEN
      voucher_code := 'BDAY' || current_year || '-' || UPPER(SUBSTRING(MD5(NEW.user_id::TEXT || current_year::TEXT), 1, 8));
      
      INSERT INTO public.vouchers (
        user_id,
        code,
        discount_percentage,
        voucher_type,
        expires_at
      ) VALUES (
        NEW.user_id,
        voucher_code,
        10,
        'birthday',
        (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day')::TIMESTAMP WITH TIME ZONE
      )
      ON CONFLICT (code) DO NOTHING;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_birthday_voucher
AFTER INSERT OR UPDATE OF birthday ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.check_birthday_voucher();
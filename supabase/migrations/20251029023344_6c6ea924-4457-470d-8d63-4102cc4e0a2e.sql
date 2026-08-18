-- Update the trigger to only award points when payment is confirmed and order is completed
CREATE OR REPLACE FUNCTION public.award_points_on_order_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Only award points when:
  -- 1. Payment status is 'paid' AND
  -- 2. Order status is 'completed' AND
  -- 3. Neither were in this state before (to prevent duplicate point awards)
  IF NEW.payment_status = 'paid' 
     AND NEW.status = 'completed' 
     AND (OLD.payment_status IS NULL 
          OR OLD.status IS NULL 
          OR OLD.payment_status != 'paid' 
          OR OLD.status != 'completed') 
  THEN
    -- Add the earned points to the user's profile
    UPDATE public.profiles
    SET points = points + NEW.points_earned
    WHERE user_id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$function$;
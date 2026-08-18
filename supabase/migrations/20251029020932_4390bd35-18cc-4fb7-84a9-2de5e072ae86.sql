-- Create a trigger to award points when order is completed
CREATE OR REPLACE FUNCTION public.award_points_on_order_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Only award points when status changes to 'completed' and it wasn't completed before
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    -- Add the earned points to the user's profile
    UPDATE public.profiles
    SET points = points + NEW.points_earned
    WHERE user_id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger on orders table
DROP TRIGGER IF EXISTS trigger_award_points_on_completion ON public.orders;
CREATE TRIGGER trigger_award_points_on_completion
  AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.award_points_on_order_completion();
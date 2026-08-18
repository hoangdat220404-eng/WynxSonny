-- Add unique constraint to prevent multiple feedbacks per order
ALTER TABLE public.feedback 
ADD CONSTRAINT unique_user_order_feedback UNIQUE (user_id, order_id);

-- Add column to track if feedback has been edited
ALTER TABLE public.feedback 
ADD COLUMN has_been_edited BOOLEAN NOT NULL DEFAULT false;

-- Create function to award points when feedback is created
CREATE OR REPLACE FUNCTION public.award_feedback_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
  -- Award 5 points when new feedback is created (INSERT only)
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles
    SET points = points + 5
    WHERE user_id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger to award points on new feedback
CREATE TRIGGER award_points_on_feedback
AFTER INSERT ON public.feedback
FOR EACH ROW
EXECUTE FUNCTION public.award_feedback_points();
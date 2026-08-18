-- Create function to send automatic order confirmation message
CREATE OR REPLACE FUNCTION public.send_order_confirmation_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Send confirmation message when payment_status becomes 'paid'
  IF NEW.payment_status = 'paid' AND (OLD.payment_status IS DISTINCT FROM 'paid') THEN
    INSERT INTO public.order_messages (
      order_id,
      user_id,
      message,
      is_admin
    ) VALUES (
      NEW.id,
      NEW.user_id,
      'Thank you for your payment! Your order has been confirmed and will be processed shortly. We''ll keep you updated on the status of your order.',
      true
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to automatically send confirmation message
CREATE TRIGGER send_confirmation_on_payment
AFTER UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.send_order_confirmation_message();
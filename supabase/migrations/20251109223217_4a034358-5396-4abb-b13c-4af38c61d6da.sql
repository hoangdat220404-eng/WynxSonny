-- Update the automatic confirmation message function with better formatting
CREATE OR REPLACE FUNCTION public.send_order_confirmation_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  order_items_text TEXT;
BEGIN
  -- Send confirmation message when payment_status becomes 'paid'
  IF NEW.payment_status = 'paid' AND (OLD.payment_status IS DISTINCT FROM 'paid') THEN
    -- Build order items list
    SELECT STRING_AGG('• ' || oi.product_name || 
           CASE WHEN oi.variant_type IS NOT NULL 
                THEN ' (' || oi.variant_type || ')' 
                ELSE '' 
           END ||
           ' - Qty: ' || oi.quantity || ' - $' || (oi.price * oi.quantity), E'\n')
    INTO order_items_text
    FROM public.order_items oi
    WHERE oi.order_id = NEW.id;

    INSERT INTO public.order_messages (
      order_id,
      user_id,
      message,
      is_admin
    ) VALUES (
      NEW.id,
      NEW.user_id,
      '🎉 Thank you for your payment!' || E'\n\n' ||
      'Your order has been confirmed and will be processed shortly.' || E'\n\n' ||
      '📦 ORDER DETAILS' || E'\n' ||
      '─────────────────' || E'\n' ||
      order_items_text || E'\n\n' ||
      '💰 TOTAL: $' || NEW.total_amount || E'\n\n' ||
      '📍 SHIPPING INFORMATION' || E'\n' ||
      '─────────────────' || E'\n' ||
      '• Address: ' || COALESCE(NEW.shipping_address, 'N/A') || E'\n' ||
      '• City: ' || COALESCE(NEW.shipping_city, 'N/A') || E'\n' ||
      '• State: ' || COALESCE(NEW.shipping_state, 'N/A') || E'\n' ||
      '• ZIP: ' || COALESCE(NEW.shipping_zip, 'N/A') || E'\n' ||
      '• Country: ' || COALESCE(NEW.shipping_country, 'N/A') || E'\n' ||
      '• Email: ' || COALESCE(NEW.shipping_email, 'N/A') || E'\n' ||
      '• Phone: ' || COALESCE(NEW.shipping_phone, 'N/A') || E'\n\n' ||
      'We will keep you updated on the status of your order. Thank you for shopping with us! 💕',
      true
    );
  END IF;
  
  RETURN NEW;
END;
$$;
-- Revoke EXECUTE from anon/authenticated/public on internal-only SECURITY DEFINER functions
DO $$
DECLARE
  fn text;
  internal_fns text[] := ARRAY[
    'send_order_confirmation_message()',
    'restore_product_stock(text,integer)',
    'award_feedback_points()',
    'award_points_on_order_completion()',
    'update_updated_at_column()',
    'handle_new_user()',
    'decrement_variant_stock(uuid,integer)',
    'restore_variant_stock(uuid,integer)',
    'check_birthday_voucher()',
    'decrement_product_stock(text,integer)',
    'generate_birthday_vouchers()',
    'deduct_stock_on_order_paid()'
  ];
BEGIN
  FOREACH fn IN ARRAY internal_fns LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO service_role', fn);
  END LOOP;
END $$;
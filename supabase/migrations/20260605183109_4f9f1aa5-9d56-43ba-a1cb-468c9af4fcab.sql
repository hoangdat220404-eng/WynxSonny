
-- Fix Security Definer View: recreate with security_invoker
DROP VIEW IF EXISTS public.feedback_public;
CREATE VIEW public.feedback_public
WITH (security_invoker = true) AS
SELECT f.id, f.rating, f.comment, f.photo_url, f.created_at, f.is_anonymous,
       f.has_been_edited, f.order_id,
       CASE WHEN f.is_anonymous THEN NULL::text ELSE p.first_name END AS reviewer_first_name,
       CASE WHEN f.is_anonymous THEN NULL::text ELSE p.last_name END AS reviewer_last_name,
       CASE WHEN f.is_anonymous THEN NULL::text ELSE p.nickname END AS reviewer_nickname
FROM public.feedback f
LEFT JOIN public.profiles p ON f.user_id = p.user_id;

GRANT SELECT ON public.feedback_public TO anon, authenticated;

-- Allow public to read feedback rows through the view (since the view now runs as the caller)
CREATE POLICY "Public can view feedback for reviews page"
ON public.feedback FOR SELECT TO anon, authenticated USING (true);

-- And profile name fields needed by the view; restrict via a dedicated policy is complex,
-- so instead make the view a SECURITY DEFINER function-backed view via a function.
-- Simpler: revert view to use SECURITY DEFINER function for row access.
DROP POLICY "Public can view feedback for reviews page" ON public.feedback;
DROP VIEW IF EXISTS public.feedback_public;

CREATE OR REPLACE FUNCTION public.get_public_feedback()
RETURNS TABLE (
  id uuid, rating integer, comment text, photo_url text,
  created_at timestamptz, is_anonymous boolean, has_been_edited boolean,
  order_id uuid, reviewer_first_name text, reviewer_last_name text, reviewer_nickname text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT f.id, f.rating, f.comment, f.photo_url, f.created_at, f.is_anonymous,
         f.has_been_edited, f.order_id,
         CASE WHEN f.is_anonymous THEN NULL ELSE p.first_name END,
         CASE WHEN f.is_anonymous THEN NULL ELSE p.last_name END,
         CASE WHEN f.is_anonymous THEN NULL ELSE p.nickname END
  FROM public.feedback f
  LEFT JOIN public.profiles p ON f.user_id = p.user_id
  ORDER BY f.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.get_public_feedback() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_feedback() TO anon, authenticated;

-- Revoke EXECUTE on SECURITY DEFINER trigger functions (they only run as triggers)
REVOKE EXECUTE ON FUNCTION public.award_feedback_points() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.award_points_on_order_completion() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.check_birthday_voucher() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.send_order_confirmation_message() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.deduct_stock_on_order_paid() FROM anon, authenticated, PUBLIC;

-- Revoke EXECUTE on internal helper functions (called only by edge functions w/ service role)
REVOKE EXECUTE ON FUNCTION public.restore_product_stock(text, integer) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.restore_variant_stock(uuid, integer) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.decrement_product_stock(text, integer) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.decrement_variant_stock(uuid, integer) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.generate_birthday_vouchers() FROM anon, authenticated, PUBLIC;

-- Keep is_admin and user_owns_order executable (used inside RLS policies evaluated by caller)
-- Keep validate_voucher_code (called via RPC from authenticated checkout)
REVOKE EXECUTE ON FUNCTION public.validate_voucher_code(text, uuid, numeric) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_voucher_code(text, uuid, numeric) TO authenticated;

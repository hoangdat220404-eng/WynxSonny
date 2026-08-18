
-- 1. Products: hide invisible products from public
DROP POLICY IF EXISTS "Anyone can view products" ON public.products;
CREATE POLICY "Public can view visible products" ON public.products
  FOR SELECT USING (is_visible = true);
CREATE POLICY "Admins can view all products" ON public.products
  FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));

-- 2. Feedback: remove public direct-table read; use feedback_public view (recreate as security_definer-equivalent by using security_invoker = false)
DROP POLICY IF EXISTS "Public can read feedback through view" ON public.feedback;
DROP VIEW IF EXISTS public.feedback_public;
CREATE VIEW public.feedback_public
WITH (security_invoker = false) AS
SELECT
  f.id, f.rating, f.comment, f.photo_url, f.created_at,
  f.is_anonymous, f.has_been_edited, f.order_id,
  CASE WHEN f.is_anonymous THEN NULL ELSE p.first_name END AS reviewer_first_name,
  CASE WHEN f.is_anonymous THEN NULL ELSE p.last_name  END AS reviewer_last_name,
  CASE WHEN f.is_anonymous THEN NULL ELSE p.nickname   END AS reviewer_nickname
FROM public.feedback f
LEFT JOIN public.profiles p ON f.user_id = p.user_id;
GRANT SELECT ON public.feedback_public TO anon, authenticated;

-- 3. Vouchers: remove user UPDATE (prevents discount tampering). Server-side admin client handles updates.
DROP POLICY IF EXISTS "Users can update their own vouchers" ON public.vouchers;

-- 4. Chat-images storage: restrict SELECT to admins/order owners, add DELETE policy
DROP POLICY IF EXISTS "Anyone can view chat images" ON storage.objects;
CREATE POLICY "Order owners and admins can view chat images"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'chat-images' AND (
      public.is_admin(auth.uid()) OR
      EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.id::text = (storage.foldername(name))[1]
          AND o.user_id = auth.uid()
      )
    )
  );
CREATE POLICY "Order owners and admins can delete chat images"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'chat-images' AND (
      public.is_admin(auth.uid()) OR
      EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.id::text = (storage.foldername(name))[1]
          AND o.user_id = auth.uid()
      )
    )
  );

-- 5. Lock down SECURITY DEFINER functions not meant for client RPC
REVOKE EXECUTE ON FUNCTION public.decrement_product_stock(text, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.decrement_variant_stock(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.restore_product_stock(text, integer)  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.restore_variant_stock(uuid, integer)  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_birthday_vouchers()          FROM PUBLIC, anon, authenticated;

-- 6. Realtime authorization: restrict who can subscribe to which channel topic
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated subscribers per scoped topic"
ON realtime.messages FOR SELECT TO authenticated
USING (
  -- Per-order chat: order owner or admin
  (
    realtime.topic() LIKE 'order-chat-%'
    AND (
      public.is_admin(auth.uid())
      OR public.user_owns_order(
           auth.uid(),
           NULLIF(substring(realtime.topic() from 12), '')::uuid
         )
    )
  )
  -- Admin-only channels
  OR (realtime.topic() IN ('new-orders','customer-messages') AND public.is_admin(auth.uid()))
  -- Cart stock broadcasts product availability (non-sensitive)
  OR (realtime.topic() = 'cart-stock')
);

CREATE POLICY "Anon may subscribe to cart-stock only"
ON realtime.messages FOR SELECT TO anon
USING (realtime.topic() = 'cart-stock');

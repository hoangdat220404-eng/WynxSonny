-- Add missing SELECT policy for admins on orders table
CREATE POLICY "Admins can view all orders"
  ON public.orders
  FOR SELECT
  USING (is_admin(auth.uid()));
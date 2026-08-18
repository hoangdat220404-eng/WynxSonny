CREATE POLICY "Users can cancel their own pending orders"
ON public.orders
FOR UPDATE
TO authenticated
USING (
  auth.uid() = user_id
  AND status = 'pending'
  AND payment_status = 'pending'
)
WITH CHECK (
  auth.uid() = user_id
  AND status = 'cancelled'
  AND payment_status = 'pending'
);
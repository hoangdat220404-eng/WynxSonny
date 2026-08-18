-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Admins can view all order messages" ON order_messages;
DROP POLICY IF EXISTS "Users can view their own order messages" ON order_messages;

-- Create permissive policies that work with OR logic
CREATE POLICY "Admins can view all order messages" 
ON order_messages 
FOR SELECT 
TO authenticated
USING (is_admin(auth.uid()));

CREATE POLICY "Users can view their own order messages" 
ON order_messages 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM orders
    WHERE orders.id = order_messages.order_id 
      AND orders.user_id = auth.uid()
  )
);
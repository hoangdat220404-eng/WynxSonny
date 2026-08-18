-- Create order_messages table for chat between admin and customers
CREATE TABLE public.order_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  message TEXT NOT NULL,
  is_admin BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.order_messages ENABLE ROW LEVEL SECURITY;

-- Admins can view all messages
CREATE POLICY "Admins can view all order messages"
ON public.order_messages
FOR SELECT
USING (is_admin(auth.uid()));

-- Users can view messages for their own orders
CREATE POLICY "Users can view their own order messages"
ON public.order_messages
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.orders
    WHERE orders.id = order_messages.order_id
    AND orders.user_id = auth.uid()
  )
);

-- Admins can insert messages
CREATE POLICY "Admins can insert order messages"
ON public.order_messages
FOR INSERT
WITH CHECK (is_admin(auth.uid()) AND is_admin = true);

-- Users can insert messages for their own orders
CREATE POLICY "Users can insert messages for their own orders"
ON public.order_messages
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.orders
    WHERE orders.id = order_messages.order_id
    AND orders.user_id = auth.uid()
  )
  AND is_admin = false
);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_messages;

-- Create index for faster queries
CREATE INDEX idx_order_messages_order_id ON public.order_messages(order_id);
CREATE INDEX idx_order_messages_created_at ON public.order_messages(created_at);
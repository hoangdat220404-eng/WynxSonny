CREATE TABLE public.admin_order_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL,
  order_id uuid NOT NULL,
  last_viewed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (admin_id, order_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_order_views TO authenticated;
GRANT ALL ON public.admin_order_views TO service_role;

ALTER TABLE public.admin_order_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view their own order views"
ON public.admin_order_views
FOR SELECT
TO authenticated
USING (admin_id = auth.uid() AND public.is_admin(auth.uid()));

CREATE POLICY "Admins can insert their own order views"
ON public.admin_order_views
FOR INSERT
TO authenticated
WITH CHECK (admin_id = auth.uid() AND public.is_admin(auth.uid()));

CREATE POLICY "Admins can update their own order views"
ON public.admin_order_views
FOR UPDATE
TO authenticated
USING (admin_id = auth.uid() AND public.is_admin(auth.uid()))
WITH CHECK (admin_id = auth.uid() AND public.is_admin(auth.uid()));

CREATE TRIGGER admin_order_views_updated_at
BEFORE UPDATE ON public.admin_order_views
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_admin_order_views_admin_order ON public.admin_order_views (admin_id, order_id);
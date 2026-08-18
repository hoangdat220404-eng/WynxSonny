CREATE OR REPLACE FUNCTION public.get_custom_catalogue()
RETURNS TABLE(id text, name text, image text[], is_available boolean, stock_quantity integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.image, p.is_available, p.stock_quantity
  FROM public.products p
  WHERE p.category = 'custom'
  ORDER BY p.created_at DESC;
$$;

REVOKE EXECUTE ON FUNCTION public.get_custom_catalogue() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_custom_catalogue() TO anon, authenticated;
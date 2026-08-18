-- Atomic stock reservation helpers
CREATE OR REPLACE FUNCTION public.decrement_variant_stock(_variant_id uuid, _qty integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_product_id text;
  v_new_total integer;
BEGIN
  -- Conditional decrement to avoid oversell
  UPDATE public.product_variants pv
  SET stock_quantity = pv.stock_quantity - _qty,
      is_available = (pv.stock_quantity - _qty) > 0,
      updated_at = now()
  WHERE pv.id = _variant_id
    AND pv.stock_quantity >= _qty
  RETURNING pv.product_id INTO v_product_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Sync parent product aggregate stock
  SELECT COALESCE(SUM(stock_quantity), 0)
  INTO v_new_total
  FROM public.product_variants
  WHERE product_id = v_product_id;

  UPDATE public.products p
  SET stock_quantity = v_new_total,
      is_available = (v_new_total > 0),
      updated_at = now()
  WHERE p.id = v_product_id;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_variant_stock(_variant_id uuid, _qty integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_product_id text;
  v_new_total integer;
BEGIN
  UPDATE public.product_variants pv
  SET stock_quantity = pv.stock_quantity + _qty,
      is_available = true,
      updated_at = now()
  WHERE pv.id = _variant_id
  RETURNING pv.product_id INTO v_product_id;

  IF v_product_id IS NOT NULL THEN
    SELECT COALESCE(SUM(stock_quantity), 0)
    INTO v_new_total
    FROM public.product_variants
    WHERE product_id = v_product_id;

    UPDATE public.products p
    SET stock_quantity = v_new_total,
        is_available = (v_new_total > 0),
        updated_at = now()
    WHERE p.id = v_product_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.decrement_product_stock(_product_id text, _qty integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.products p
  SET stock_quantity = p.stock_quantity - _qty,
      is_available = (p.stock_quantity - _qty) > 0,
      updated_at = now()
  WHERE p.id = _product_id
    AND p.stock_quantity >= _qty;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_product_stock(_product_id text, _qty integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.products p
  SET stock_quantity = p.stock_quantity + _qty,
      is_available = true,
      updated_at = now()
  WHERE p.id = _product_id;
END;
$$;
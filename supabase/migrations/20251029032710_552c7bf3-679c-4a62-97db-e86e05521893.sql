-- Add variant_id to order_items for precise variant tracking
ALTER TABLE public.order_items
ADD COLUMN IF NOT EXISTS variant_id uuid;

-- Add stock_deducted flag to orders to ensure idempotent stock updates
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS stock_deducted boolean NOT NULL DEFAULT false;

-- Function to deduct stock when an order is marked as paid
CREATE OR REPLACE FUNCTION public.deduct_stock_on_order_paid()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  oi RECORD;
  v_product_id text;
  current_total integer;
BEGIN
  -- Only run when payment_status transitions to 'paid' and we haven't deducted yet
  IF NEW.payment_status = 'paid' AND (OLD.payment_status IS DISTINCT FROM 'paid') AND NEW.stock_deducted = false THEN
    FOR oi IN SELECT * FROM public.order_items WHERE order_id = NEW.id LOOP
      IF oi.variant_type IS NOT NULL THEN
        IF oi.variant_id IS NOT NULL THEN
          -- Update specific variant by its UUID and capture product_id
          UPDATE public.product_variants pv
          SET stock_quantity = GREATEST(0, pv.stock_quantity - oi.quantity),
              is_available = (GREATEST(0, pv.stock_quantity - oi.quantity) > 0),
              updated_at = now()
          WHERE pv.id = oi.variant_id
          RETURNING pv.product_id INTO v_product_id;

          -- Sync parent product aggregate stock
          SELECT COALESCE(SUM(stock_quantity), 0)
          INTO current_total
          FROM public.product_variants
          WHERE product_id = v_product_id;

          UPDATE public.products p
          SET stock_quantity = current_total,
              is_available = (current_total > 0),
              updated_at = now()
          WHERE p.id = v_product_id;

        ELSIF oi.product_id IS NOT NULL THEN
          -- Fallback: locate variant by (product_id, variant_type)
          UPDATE public.product_variants pv
          SET stock_quantity = GREATEST(0, pv.stock_quantity - oi.quantity),
              is_available = (GREATEST(0, pv.stock_quantity - oi.quantity) > 0),
              updated_at = now()
          WHERE pv.product_id = oi.product_id
            AND pv.variant_type = oi.variant_type
          RETURNING pv.product_id INTO v_product_id;

          IF v_product_id IS NOT NULL THEN
            SELECT COALESCE(SUM(stock_quantity), 0)
            INTO current_total
            FROM public.product_variants
            WHERE product_id = v_product_id;

            UPDATE public.products p
            SET stock_quantity = current_total,
                is_available = (current_total > 0),
                updated_at = now()
            WHERE p.id = v_product_id;
          END IF;
        END IF;
      ELSE
        -- Non-variant item: deduct directly from product
        UPDATE public.products p
        SET stock_quantity = GREATEST(0, p.stock_quantity - oi.quantity),
            is_available = (GREATEST(0, p.stock_quantity - oi.quantity) > 0),
            updated_at = now()
        WHERE p.id = oi.product_id;
      END IF;
    END LOOP;

    -- Mark as deducted to prevent double-deduction
    NEW.stock_deducted = true;
  END IF;

  RETURN NEW;
END;
$$;

-- Ensure a single trigger exists
DROP TRIGGER IF EXISTS trg_deduct_stock_on_paid ON public.orders;
CREATE TRIGGER trg_deduct_stock_on_paid
AFTER UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.deduct_stock_on_order_paid();
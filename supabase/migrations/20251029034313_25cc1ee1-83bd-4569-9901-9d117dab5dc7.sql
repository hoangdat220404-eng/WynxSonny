-- Update the stock management trigger to handle all orders (including legacy ones)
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
  -- Deduct stock when payment_status transitions to 'paid' and we haven't deducted yet
  IF NEW.payment_status = 'paid' AND (OLD.payment_status IS DISTINCT FROM 'paid') AND (NEW.stock_deducted = false OR NEW.stock_deducted IS NULL) THEN
    RAISE LOG 'Deducting stock for order %', NEW.id;
    
    FOR oi IN SELECT * FROM public.order_items WHERE order_id = NEW.id LOOP
      RAISE LOG 'Processing item: product_id=%, variant_type=%, variant_id=%, quantity=%', oi.product_id, oi.variant_type, oi.variant_id, oi.quantity;
      
      IF oi.variant_type IS NOT NULL THEN
        IF oi.variant_id IS NOT NULL THEN
          -- Update specific variant by its UUID
          UPDATE public.product_variants pv
          SET stock_quantity = GREATEST(0, pv.stock_quantity - oi.quantity),
              is_available = (GREATEST(0, pv.stock_quantity - oi.quantity) > 0),
              updated_at = now()
          WHERE pv.id = oi.variant_id
          RETURNING pv.product_id INTO v_product_id;

          RAISE LOG 'Updated variant % for product %', oi.variant_id, v_product_id;

          -- Sync parent product aggregate stock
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
            
            RAISE LOG 'Synced product % total stock to %', v_product_id, current_total;
          END IF;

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

  -- Restore stock when status transitions to 'cancelled'
  -- Work for both new orders (with stock_deducted flag) and legacy orders
  IF NEW.status = 'cancelled' AND (OLD.status IS DISTINCT FROM 'cancelled') THEN
    RAISE LOG 'Restoring stock for cancelled order %', NEW.id;
    
    FOR oi IN SELECT * FROM public.order_items WHERE order_id = NEW.id LOOP
      RAISE LOG 'Restoring item: product_id=%, variant_type=%, variant_id=%, quantity=%', oi.product_id, oi.variant_type, oi.variant_id, oi.quantity;
      
      IF oi.variant_type IS NOT NULL THEN
        IF oi.variant_id IS NOT NULL THEN
          -- Restore to specific variant by its UUID
          UPDATE public.product_variants pv
          SET stock_quantity = pv.stock_quantity + oi.quantity,
              is_available = true,
              updated_at = now()
          WHERE pv.id = oi.variant_id
          RETURNING pv.product_id INTO v_product_id;

          RAISE LOG 'Restored variant % for product %', oi.variant_id, v_product_id;

          -- Sync parent product aggregate stock
          IF v_product_id IS NOT NULL THEN
            SELECT COALESCE(SUM(stock_quantity), 0)
            INTO current_total
            FROM public.product_variants
            WHERE product_id = v_product_id;

            UPDATE public.products p
            SET stock_quantity = current_total,
                is_available = true,
                updated_at = now()
            WHERE p.id = v_product_id;
            
            RAISE LOG 'Synced product % total stock to %', v_product_id, current_total;
          END IF;

        ELSIF oi.product_id IS NOT NULL THEN
          -- Fallback: restore to variant by (product_id, variant_type)
          UPDATE public.product_variants pv
          SET stock_quantity = pv.stock_quantity + oi.quantity,
              is_available = true,
              updated_at = now()
          WHERE pv.product_id = oi.product_id
            AND pv.variant_type = oi.variant_type
          RETURNING pv.product_id INTO v_product_id;

          RAISE LOG 'Restored variant by lookup for product %', v_product_id;

          IF v_product_id IS NOT NULL THEN
            SELECT COALESCE(SUM(stock_quantity), 0)
            INTO current_total
            FROM public.product_variants
            WHERE product_id = v_product_id;

            UPDATE public.products p
            SET stock_quantity = current_total,
                is_available = true,
                updated_at = now()
            WHERE p.id = v_product_id;
          END IF;
        END IF;
      ELSE
        -- Non-variant item: restore directly to product
        UPDATE public.products p
        SET stock_quantity = p.stock_quantity + oi.quantity,
            is_available = true,
            updated_at = now()
        WHERE p.id = oi.product_id;
        
        RAISE LOG 'Restored non-variant product %', oi.product_id;
      END IF;
    END LOOP;

    -- Mark as not deducted since we've restored the stock
    NEW.stock_deducted = false;
  END IF;

  RETURN NEW;
END;
$$;
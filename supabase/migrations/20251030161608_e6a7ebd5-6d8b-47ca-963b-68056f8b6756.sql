-- Create trigger to deduct stock when order is paid (only this one is missing)
CREATE TRIGGER trigger_deduct_stock_on_order_paid
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.deduct_stock_on_order_paid();
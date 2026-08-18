-- Drop existing insert policy if it exists
DROP POLICY IF EXISTS "Admins can insert vouchers" ON public.vouchers;

-- Create policy to allow admins to insert vouchers
CREATE POLICY "Admins can insert vouchers"
ON public.vouchers
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role = 'admin'
  )
);

-- Drop existing update policy if it exists
DROP POLICY IF EXISTS "Admins can update vouchers" ON public.vouchers;

-- Create policy to allow admins to update vouchers
CREATE POLICY "Admins can update vouchers"
ON public.vouchers
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role = 'admin'
  )
);
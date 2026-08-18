
-- 1) Prevent users from self-modifying protected profile fields (points, birthday_changes_count)
CREATE OR REPLACE FUNCTION public.prevent_protected_profile_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only enforce for non-service-role callers (i.e., end-user updates via PostgREST)
  IF current_setting('request.jwt.claims', true) IS NOT NULL
     AND coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' THEN
    NEW.points := OLD.points;
    NEW.birthday_changes_count := OLD.birthday_changes_count;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_protected_profile_changes_trg ON public.profiles;
CREATE TRIGGER prevent_protected_profile_changes_trg
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.prevent_protected_profile_changes();

-- 2) Enforce feedback one-time edit limit at DB level
DROP POLICY IF EXISTS "Users can update their own feedback" ON public.feedback;
CREATE POLICY "Users can update their own feedback"
ON public.feedback
FOR UPDATE
USING (auth.uid() = user_id AND has_been_edited = false)
WITH CHECK (auth.uid() = user_id AND has_been_edited = true);

-- Ensure has_been_edited flips to true on user edit
CREATE OR REPLACE FUNCTION public.mark_feedback_edited()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' THEN
    NEW.has_been_edited := true;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS mark_feedback_edited_trg ON public.feedback;
CREATE TRIGGER mark_feedback_edited_trg
BEFORE UPDATE ON public.feedback
FOR EACH ROW
EXECUTE FUNCTION public.mark_feedback_edited();

-- 3) Convert helper SECURITY DEFINER functions used only inside RLS to SECURITY INVOKER
--    They read tables the invoking user can already read via existing RLS policies.
ALTER FUNCTION public.is_admin(uuid) SECURITY INVOKER;
ALTER FUNCTION public.user_owns_order(uuid, uuid) SECURITY INVOKER;

-- Revoke EXECUTE from anon on functions that don't need anonymous access
REVOKE EXECUTE ON FUNCTION public.validate_voucher_code(text, uuid, numeric) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_public_feedback() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_custom_catalogue() FROM PUBLIC;

-- 4) Storage: chat-images policies (bucket is now private; enforce via signed URLs + RLS)
DROP POLICY IF EXISTS "Order owners and admins can view chat images" ON storage.objects;
CREATE POLICY "Order owners and admins can view chat images"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'chat-images'
  AND (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id::text = split_part(name, '/', 1)
        AND o.user_id = auth.uid()
    )
  )
);

DROP POLICY IF EXISTS "Users and admins can upload chat images" ON storage.objects;
CREATE POLICY "Users and admins can upload chat images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'chat-images'
  AND (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id::text = split_part(name, '/', 1)
        AND o.user_id = auth.uid()
    )
  )
);

-- ============================================================
-- Lock function search_path
-- Advisors: function_search_path_mutable (0011)
-- A role-mutable search_path lets a caller prepend a schema and
-- shadow built-ins (e.g. pg_catalog) before the function resolves
-- references. Pinning search_path on the function definition
-- removes that vector.
-- ============================================================

ALTER FUNCTION public.update_food_search_vector()
  SET search_path = public, pg_catalog;

ALTER FUNCTION public.handle_new_user()
  SET search_path = public, pg_catalog;

-- ============================================================
-- Revoke EXECUTE on handle_new_user from API roles
-- Advisors: anon_security_definer_function_executable (0028),
--           authenticated_security_definer_function_executable (0029)
-- handle_new_user is only meant to fire from the on_auth_user_created
-- trigger. As a SECURITY DEFINER function in the public schema, it was
-- additionally exposed via /rest/v1/rpc/handle_new_user. The trigger
-- continues to fire because the function still runs as its owner.
-- ============================================================

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated;

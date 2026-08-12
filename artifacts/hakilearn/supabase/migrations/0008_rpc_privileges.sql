-- =============================================================================
-- Build Pack 002 — Multi-Tenant Database Foundation
-- Migration 0008: RPC EXECUTE privileges
-- =============================================================================
--
-- Every controlled RPC re-validates the caller internally, but we still apply
-- least-privilege EXECUTE grants: authenticated may call them; anon and PUBLIC
-- may not. This keeps anonymous callers off the privileged surface entirely and
-- makes the exposure explicit.
-- =============================================================================

-- Revoke PUBLIC/anon defaults, then grant EXECUTE to authenticated only.
revoke all on function public.assign_role(uuid, text, uuid)          from public, anon;
revoke all on function public.revoke_role(uuid)                       from public, anon;
revoke all on function public.add_school_membership(uuid, uuid)       from public, anon;
revoke all on function public.set_membership_active(uuid, boolean)    from public, anon;
revoke all on function public.set_user_active_status(uuid, boolean)   from public, anon;
revoke all on function public.soft_delete_user_profile(uuid)          from public, anon;
revoke all on function public.restore_user_profile(uuid)              from public, anon;

grant execute on function public.assign_role(uuid, text, uuid)        to authenticated;
grant execute on function public.revoke_role(uuid)                    to authenticated;
grant execute on function public.add_school_membership(uuid, uuid)    to authenticated;
grant execute on function public.set_membership_active(uuid, boolean) to authenticated;
grant execute on function public.set_user_active_status(uuid, boolean) to authenticated;
grant execute on function public.soft_delete_user_profile(uuid)       to authenticated;
grant execute on function public.restore_user_profile(uuid)           to authenticated;

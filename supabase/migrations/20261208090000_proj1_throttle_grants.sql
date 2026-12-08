-- PROJ-1 BUG-1: the throttle functions run as security invoker and are executable by service_role
-- only, but 20261207182323 revoked the default table grants without granting service_role.
-- RLS bypass does not replace table privileges, so every call failed with 42501.
-- Grant exactly the operations the throttle and cleanup functions use.

grant select, insert, update, delete on table public.auth_throttle_events to service_role;
grant select, insert, update, delete on table public.auth_throttle_locks to service_role;
grant usage, select on sequence public.auth_throttle_events_id_seq to service_role;

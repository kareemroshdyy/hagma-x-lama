-- The review policies in 0012 are row filters; they only take effect once the
-- authenticated role also has table-level privileges. Without these grants a
-- SELECT fails with "permission denied for table" (42501) before RLS is reached.
-- (Insert still goes through the security-definer RPC, which needs no grant.)

grant select, update on team_registrations to authenticated;
grant select on team_registration_players to authenticated;

-- Owner-managed tournament settings and staff roles.
-- Both are owner-only on purpose: an organizer runs the tournament but cannot
-- rewrite the rules or hand out roles (that would be a privilege-escalation
-- path). RLS decides which rows; the GRANT gives the table privilege.

-- Tournament rules (points, squad sizes, tie-breakers): owner may update.
create policy "owner updates tournament" on tournaments
  for update using (public.jwt_role() = 'owner')
  with check (public.jwt_role() = 'owner');

-- Staff roles: owner may change any profile's role / display name.
create policy "owner updates profiles" on profiles
  for update using (public.jwt_role() = 'owner')
  with check (public.jwt_role() = 'owner');

grant update on tournaments, profiles to authenticated;

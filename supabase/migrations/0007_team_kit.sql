-- Each team wears its own kit (1..40), which also picks its background pattern.
alter table teams
  add column if not exists kit int;

-- LOCAL TESTING ONLY: run after test_stub_auth.sql and schema.sql.
\set ON_ERROR_STOP on
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'admin@test.local', '{}'),
  ('22222222-2222-2222-2222-222222222222', 'intruder@test.local', '{"role":"admin"}');
update public.profiles set role = 'admin' where email = 'admin@test.local';

do $$
declare n int; g text;
begin
  -- admin can create and read; grade is generated
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111"}', true);
  set local role authenticated;
  insert into public.students (roll_number, full_name, email, branch, year, marks)
  values ('T001', 'Test Person', 't@test.local', 'CSE', 1, 89.99) returning grade into g;
  assert g = 'A+', 'grade boundary';
  assert (public.student_stats() ->> 'total')::int = 1, 'admin stats';

  -- a signed-up user who claims to be admin gets nothing
  perform set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222"}', true);
  select count(*) into n from public.students; assert n = 0, 'pending user read';
  select count(*) into n from public.profiles; assert n = 1, 'sees only own profile';
  assert (public.student_stats() ->> 'total')::int = 0, 'pending stats';
  update public.students set marks = 1; get diagnostics n = row_count; assert n = 0, 'pending update';
  delete from public.students; get diagnostics n = row_count; assert n = 0, 'pending delete';
  begin
    insert into public.students (roll_number, full_name, email, branch, year, marks)
    values ('T002', 'Bad Actor', 'b@test.local', 'CSE', 1, 50);
    raise exception 'pending insert succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set role = 'admin';
    raise exception 'role escalation succeeded';
  exception when insufficient_privilege then null;
  end;

  -- anonymous visitors have no privileges at all
  set local role anon;
  begin
    perform 1 from public.students; raise exception 'anon read succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.student_stats(); raise exception 'anon rpc succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;
\echo ALL POLICY TESTS PASSED

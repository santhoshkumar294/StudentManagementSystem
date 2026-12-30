-- 1. Create the user first: Supabase > Authentication > Users > Add user
--    (tick "Auto Confirm User").
-- 2. Replace the email below and run this in the SQL Editor.
update public.profiles
set role = 'admin', full_name = 'College Admin'
where email = 'admin@example.com';

-- Should return one row with role = admin.
select email, full_name, role from public.profiles where role = 'admin';

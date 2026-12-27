-- Run once as the project postgres administrator, before the first deploy.
-- No embedded password. Set it privately using psql's password prompt.
begin;
do $roles$
begin
  if not exists (select from pg_roles where rolname='world_server') then
    create role world_server nologin noinherit;
  end if;
  if not exists (select from pg_roles where rolname='garage_login') then
    create role garage_login login noinherit;
  end if;
  if exists (
    select from pg_roles where rolname in ('world_server','garage_login')
    and (rolsuper or rolbypassrls or rolinherit or rolcreaterole or rolcreatedb
         or rolreplication or rolcanlogin <> (rolname='garage_login'))
  ) or exists (
    select from pg_auth_members m join pg_roles r on r.oid=m.member
    where r.rolname='world_server' or
      (r.rolname='garage_login' and (m.roleid <> 'world_server'::regrole or m.admin_option))
  ) then
    raise exception 'Unexpected application role privileges. Review manually.';
  end if;
end
$roles$;
grant world_server to garage_login with inherit false, set true;
commit;

-- Private schema. Browser roles never get a database write path.
do $$ begin
  if not exists(select from pg_roles where rolname='world_server') then
    create role world_server nologin noinherit;
  end if;
end $$;
grant world_server to postgres;
create schema game;
revoke all on schema game from public, anon, authenticated;
grant usage on schema game to world_server;
alter default privileges in schema game revoke execute on functions from public;

-- Only the server can ask whether an already verified token still has a live session.
create function game.session_valid(p_user uuid, p_session uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select exists (
    select from auth.sessions s join auth.users u on u.id=s.user_id
    where s.id=p_session and u.id=p_user and u.email_confirmed_at is not null
      and u.deleted_at is null and not u.is_anonymous
      and (s.not_after is null or s.not_after > now())
      and (u.banned_until is null or u.banned_until <= now())
  );
$$;
revoke all on function game.session_valid(uuid,uuid) from public,anon,authenticated;
grant execute on function game.session_valid(uuid,uuid) to world_server;

create table game.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[a-zA-Z0-9_]{3,24}$'),
  bio text not null default '' check(length(bio)<=160),
  locked boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index username_ci on game.profiles (lower(username) text_pattern_ops);
create table game.characters (
  owner uuid primary key references game.profiles(id) on delete cascade,
  appearance jsonb not null check(jsonb_typeof(appearance)='object')
);
create table game.player_settings (
  owner uuid primary key references game.profiles(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb check(jsonb_typeof(settings)='object')
);
create table game.garages (
  owner uuid primary key references game.profiles(id) on delete cascade,
  public_access boolean not null default false
);
create index garage_public on game.garages(owner) where public_access;
create table game.garage_members (
  owner uuid not null references game.garages(owner) on delete cascade,
  visitor uuid not null references game.profiles(id) on delete cascade,
  permission text not null default 'visit' check(permission='visit'),
  expires_at timestamptz not null,
  primary key(owner,visitor), check(owner<>visitor)
);
create index invitations on game.garage_members(visitor,expires_at);
create table game.player_saves (
  owner uuid primary key references game.profiles(id) on delete cascade,
  schema_version smallint not null default 1 check(schema_version=1),
  revision bigint not null default 0 check(revision>=0),
  state jsonb not null check(jsonb_typeof(state)='object' and state ? 'cash' and jsonb_typeof(state->'cash')='number'),
  balance_cents bigint generated always as (((state->>'cash')::numeric * 100)::bigint) stored,
  timers jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  check (balance_cents between 0 and 9007199254740991),
  check (round((state->>'cash')::numeric,2)=(state->>'cash')::numeric)
);
-- Read models use the stable game ID within the account, including 'main'.
create table game.pcs (
  owner uuid not null references game.player_saves(owner) on delete cascade,
  pc_id text not null, bay integer not null check(bay>=0), label text not null,
  build jsonb not null, placement jsonb not null,
  primary key(owner,pc_id), unique(owner,bay) deferrable initially deferred
);
create table game.inventory (
  owner uuid not null references game.player_saves(owner) on delete cascade,
  component text not null, quantity bigint not null check(quantity>0),
  primary key(owner,component)
);
create table game.ai_models (
  owner uuid not null references game.player_saves(owner) on delete cascade,
  model_id text not null, pc_id text, model jsonb not null,
  primary key(owner,model_id),
  foreign key(owner,pc_id) references game.pcs(owner,pc_id) deferrable initially deferred
);
create index ai_hosts on game.ai_models(owner,pc_id);
create table game.contracts (
  owner uuid not null references game.player_saves(owner) on delete cascade,
  deal_id bigint not null, status text not null, details jsonb not null,
  primary key(owner,deal_id)
);
create table game.transactions (
  owner uuid not null references game.profiles(id) on delete cascade,
  request_id uuid not null, request_hash text not null, kind text not null,
  revision bigint not null, delta_cents bigint not null, balance_cents bigint not null check(balance_cents>=0),
  receipt jsonb not null, created_at timestamptz not null default now(),
  primary key(owner,request_id), unique(owner,revision)
);
create index ledger on game.transactions(owner,created_at desc);
create table game.migration_records (
  owner uuid primary key references game.profiles(id) on delete cascade,
  source_version text not null check(source_version in ('new','garage.v2')),
  digest text unique, object_key text unique,
  state text not null check(state in ('review','approved','committed','rejected')),
  created_at timestamptz not null default now(), committed_at timestamptz,
  check((state='committed')=(committed_at is not null)),
  check(source_version='new' or (digest is not null and object_key is not null))
);
create table game.friendships (
  a uuid not null references game.profiles(id) on delete cascade,
  b uuid not null references game.profiles(id) on delete cascade,
  created_at timestamptz not null default now(), primary key(a,b), check(a<b)
);
create index friend_reverse on game.friendships(b);
create table game.friend_requests (
  sender uuid not null references game.profiles(id) on delete cascade,
  recipient uuid not null references game.profiles(id) on delete cascade,
  created_at timestamptz not null default now(), primary key(sender,recipient), check(sender<>recipient)
);
create unique index request_pair on game.friend_requests(least(sender,recipient),greatest(sender,recipient));
create index friend_inbox on game.friend_requests(recipient);
create table game.blocks (
  owner uuid not null references game.profiles(id) on delete cascade,
  target uuid not null references game.profiles(id) on delete cascade,
  primary key(owner,target),check(owner<>target)
);
create index reverse_block on game.blocks(target);
create table game.messages (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references game.profiles(id) on delete cascade,
  recipient uuid references game.profiles(id) on delete cascade,
  room text, body text not null check(length(body) between 1 and 360),
  created_at timestamptz not null default now(),
  check((recipient is null)<>(room is null)), check(sender<>recipient)
);
create index room_messages on game.messages(room,created_at desc) where room is not null;
create index user_messages on game.messages(sender,recipient,created_at desc);
create index direct_inbox on game.messages(recipient,created_at desc);
create table game.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references game.profiles(id) on delete cascade,
  target uuid not null references game.profiles(id) on delete cascade,
  reason text not null check(length(reason) between 3 and 500),
  created_at timestamptz not null default now(), check(reporter<>target)
);
create index report_source on game.reports(reporter);
create index report_target on game.reports(target);
create table game.audit (
  id uuid primary key default gen_random_uuid(),
  actor uuid, action text not null, outcome text not null, request_id uuid,
  created_at timestamptz not null default now()
);
create index audit_by_actor on game.audit(actor,created_at desc);

-- The server login is granted membership separately, never via a browser JWT.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname='game' loop
    execute format('alter table game.%I enable row level security',t);
    execute format('revoke all on game.%I from anon, authenticated, public',t);
    execute format('create policy backend on game.%I for all to world_server using(true) with check(true)',t);
    execute format('grant select, insert on game.%I to world_server',t);
    if t in ('friendships','friend_requests','blocks','garage_members','pcs','inventory','ai_models','contracts') then
      execute format('grant delete on game.%I to world_server',t);
    end if;
    if t in ('player_saves','characters','player_settings','garages','garage_members','pcs','inventory','ai_models','contracts') then
      execute format('grant update on game.%I to world_server',t);
    end if;
  end loop;
end $$;
grant update(username,bio) on game.profiles to world_server;
grant update(state,committed_at) on game.migration_records to world_server;
-- Approval and moderation are operations tasks. Runtime may only finish imports.
create function game.enforce_import() returns trigger language plpgsql set search_path='' as $$
begin
  if current_user='world_server' and
     ((tg_op='UPDATE' and not (old.state='approved' and new.state='committed'))
       or (tg_op='INSERT' and new.state<>(case when new.source_version='new' then 'committed' else 'review' end))) then
    raise exception 'migration not approved';
  end if;
  return new;
end $$;
create trigger import_guard before insert or update on game.migration_records
  for each row execute function game.enforce_import();

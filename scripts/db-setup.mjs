// Creates the ProofReady tables. Safe to run twice: node --env-file=.env.local scripts/db-setup.mjs
import postgres from "postgres";
const sql = postgres(process.env.DATABASE_URL, { prepare: false, ssl: "require", max: 1, connect_timeout: 5, onnotice: () => {} });
try {
  await sql.begin(async (tx) => {
    await tx`create schema if not exists proofready`;
    await tx`create table if not exists proofready.records (
      sandbox text not null, collection text not null, id text not null, data jsonb not null,
      updated_at timestamptz not null default now(), primary key (sandbox, collection, id))`;
    await tx`create index if not exists records_updated_idx on proofready.records (updated_at)`;
    await tx`create table if not exists proofready.audit_log (
      seq integer not null, sandbox text not null, at timestamptz not null, actor text not null, action text not null,
      payload text not null, prev_hash text not null, hash text not null, primary key (sandbox, seq))`;
    await tx`create index if not exists audit_at_idx on proofready.audit_log (at)`;
    await tx`alter table proofready.records enable row level security`;
    await tx`alter table proofready.audit_log enable row level security`;
    await tx`create or replace function proofready.refuse_audit_edit() returns trigger language plpgsql set search_path = '' as $$
      begin
        if tg_op = 'DELETE' and current_setting('proofready.purge', true) = 'on' then return old; end if;
        raise exception 'audit_log is append-only';
      end $$`;
    await tx`drop trigger if exists audit_append_only on proofready.audit_log`;
    await tx`create trigger audit_append_only before update or delete on proofready.audit_log for each row execute function proofready.refuse_audit_edit()`;
    await tx`revoke all on schema proofready from public, anon, authenticated`;
    await tx`revoke all on all tables in schema proofready from public, anon, authenticated`;
    await tx`revoke all on function proofready.refuse_audit_edit() from public, anon, authenticated`;
  });
  console.log(await sql`select relname, relrowsecurity from pg_class where relnamespace = 'proofready'::regnamespace and relkind = 'r'`);
} finally { await sql.end(); }

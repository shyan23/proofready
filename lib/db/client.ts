import "server-only";
import postgres from "postgres";
const g = globalThis as unknown as { prSql?: postgres.Sql };
// The transaction pooler can stall when several queries share one connection, so each waits its turn.
const ONE_AT_A_TIME = { max_pipeline: 1 } as object;
export function db(): postgres.Sql {
  if (!process.env.DATABASE_URL) throw new Error("No database configured");
  return (g.prSql ??= postgres(process.env.DATABASE_URL, { prepare: false, ssl: "require", max: 5, idle_timeout: 5, connect_timeout: 5, ...ONE_AT_A_TIME }));
}

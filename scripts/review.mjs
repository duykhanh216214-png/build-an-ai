// Separate operator tool. No approval route exists in the game server.
import { operator, storage, failure } from "./operations.mjs";
import { digest, validateLegacy } from "../server/legacy.ts";
import { uuid } from "../server/validation.ts";
const [action = "list", owner, expected, flag] = process.argv.slice(2);
async function main() {
  const db = operator();
  await db.connect();
  try {
    if (action === "list") {
      const { rows } = await db.query(
        "select m.owner,p.username,m.digest,m.created_at from game.migration_records m join game.profiles p on p.id=m.owner where state='review' order by m.created_at",
      );
      console.log(JSON.stringify(rows, null, 2));
      return;
    }
    if (
      !["inspect", "approve", "reject"].includes(action) ||
      !uuid.safeParse(owner).success ||
      !/^[a-f0-9]{64}$/.test(expected ?? "")
    )
      throw Error("Invalid arguments");
    const {
      rows: [row],
    } = await db.query(
      "select object_key from game.migration_records where owner=$1 and digest=$2 and state='review'",
      [owner, expected],
    );
    if (!row || row.object_key !== owner + "/" + expected + ".json")
      throw Error("Already reviewed or changed");
    if (action !== "reject") {
      const { data } = await storage().download(row.object_key);
      if (!data) throw Error("Missing backup");
      const raw = JSON.parse(await data.text());
      if (digest(raw) !== expected) throw Error("Backup digest mismatch");
      const state = validateLegacy(raw);
      console.log(
        JSON.stringify({
          owner,
          digest: expected,
          cash: state.cash,
          minutes: state.minutes,
          inventory: state.stock,
          machines: Object.values(state.fleet.byId).map((x) => ({
            id: x.id,
            components: (x.stored ?? state).pc.mounted,
          })),
          deals: state.business.deals.length,
          rep: state.business.rep,
        }),
      );
    }
    if (action === "inspect") return;
    if (flag !== "--confirm") throw Error("Explicit operator decision required");
    await db.query("begin");
    const updated = await db.query(
      `update game.migration_records set state=$3 where owner=$1 and digest=$2 and state='review'
    and not exists(select 1 from game.player_saves where owner=$1)`,
      [owner, expected, action === "approve" ? "approved" : "rejected"],
    );
    if (updated.rowCount !== 1) throw Error("Review conflict");
    await db.query("insert into game.audit(actor,action,outcome) values($1,'operator.review',$2)", [
      owner,
      action,
    ]);
    await db.query("commit");
    console.log("Recorded", action);
  } catch (e) {
    await db.query("rollback").catch(() => {});
    throw e;
  } finally {
    await db.end();
  }
}
await main().catch(failure);

import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";

const migration = (name: string) => readFileSync(`worker/migrations/${name}.sql`, "utf8");

/** A database in memory, as it was before the second migration, with votes in it. */
function before() {
  const db = new DatabaseSync(":memory:");
  db.exec(migration("0001_init"));
  db.exec("INSERT INTO ballots VALUES (5,'a','kg','n1',1000), (5,'b','kg','n1',2000), (5,'c','ge','n2',3000), (0,'a','us','n1',1)");
  db.exec("UPDATE ballots SET player = 'mx' WHERE voter = 'b'");
  return db;
}
const results = (db: DatabaseSync) => db.prepare("SELECT stage, total, votes FROM results ORDER BY stage").all().map((r) => [r.stage, r.total, JSON.parse(String(r.votes))]);

describe("the votes in the database", () => {
  it("survive the move to one row per episode", () => {
    const db = before();
    db.exec(migration("0002_limits_and_costs"));
    expect(results(db)).toEqual([[0, 1, { us: 1 }], [5, 3, { kg: 1, mx: 1, ge: 1 }]]);
    expect(db.prepare("SELECT COUNT(*) AS n FROM ballots").get()).toEqual({ n: 4 });
    db.prepare("SELECT * FROM tally, usage").all(); // the old Worker needs both until the new one is up
  });

  it("stay right when ballots are added, moved or taken out again", () => {
    const db = before();
    db.exec(migration("0002_limits_and_costs"));
    db.exec("INSERT INTO ballots (stage, voter, player, net, at) VALUES (5,'d','kg','n3',1), (4,'d','as','n3',1)");
    expect(results(db)).toEqual([[0, 1, { us: 1 }], [4, 1, { as: 1 }], [5, 4, { kg: 2, mx: 1, ge: 1 }]]);
    db.exec("UPDATE ballots SET player = 'ge' WHERE stage = 5 AND voter = 'd'");
    expect(results(db).at(-1)).toEqual([5, 4, { kg: 1, mx: 1, ge: 2 }]);
    db.exec("DELETE FROM ballots WHERE stage = 5 AND net = 'n1'"); // how stuffed ballots are cleaned up
    expect(results(db).at(-1)).toEqual([5, 2, { kg: 0, mx: 0, ge: 2 }]);
  });

  it("are counted per network without reading them all", () => {
    const db = before();
    db.exec(migration("0002_limits_and_costs"));
    const plan = db.prepare("EXPLAIN QUERY PLAN SELECT COUNT(*), SUM(at > 5) FROM ballots WHERE stage = 5 AND net = 'n1' AND at > 100").all();
    expect(JSON.stringify(plan)).toContain("USING COVERING INDEX ballots_net (stage=? AND net=? AND at>?)");
  });
});

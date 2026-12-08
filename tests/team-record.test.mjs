import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("../src/data/team-record.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { summarizeRecord } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("standings totals count each verified final once and preserve missing records", () => {
  const win = { id: "win", dataStatus: "verified", status: "final", teamScore: 61, opponentScore: 53 };
  const loss = { ...win, id: "loss", teamScore: 44, opponentScore: 58 };
  const scheduled = { ...win, id: "scheduled", status: "scheduled" };
  const unverified = { ...win, id: "unverified", dataStatus: "placeholder" };
  const missing = { ...win, id: "missing", opponentScore: undefined };

  assert.deepEqual(summarizeRecord([win, win, loss, scheduled, unverified, missing]), {
    record: "1-1", percentage: 0.5, pointsFor: 105, pointsAgainst: 111,
  });
  assert.equal(summarizeRecord([scheduled, unverified, missing]).percentage, null);
});

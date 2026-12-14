/* Plain node test: no dependencies. Run with `node tests/test_app.js`. */

const assert = require("assert");
const app = require("../app.js");

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log("ok   " + name);
  } catch (error) {
    console.error("FAIL " + name);
    console.error("     " + error.message);
    process.exitCode = 1;
  }
}

const GOOD = `shot,duration_s,subject_action,camera_angle,camera_height,lens,lighting,movement,must_keep,acceptance
1,0.50,"hands open the sack, top fold first","front, above",counter height,"tight, 50mm","warm daylight","hands move",no,"the print stays sharp"
2,2.40,"a hand turns the paddle","over the shoulder",above the drum,"close, 35mm","one warm source","paddle turns",yes,"the beans keep their shape"
`;

test("parses quoted fields with commas", () => {
  const rows = app.parseCsv(GOOD);
  assert.strictEqual(rows.length, 3);
  assert.strictEqual(rows[1][2], "hands open the sack, top fold first");
});

test("a good list has no problems", () => {
  const result = app.load(GOOD);
  assert.deepStrictEqual(result.problems, []);
  assert.strictEqual(result.shots.length, 2);
});

test("stats add up", () => {
  const stats = app.load(GOOD).stats;
  assert.strictEqual(stats.shots, 2);
  assert.strictEqual(stats.total, 2.9);
  assert.strictEqual(stats.holds.length, 1);
  assert.deepStrictEqual(stats.mustKeep, ["2"]);
});

test("a missing column is reported", () => {
  const text = GOOD.replace(",acceptance", "");
  const problems = app.load(text).problems;
  assert.ok(problems.some((p) => p.indexOf("missing column: acceptance") === 0), problems.join("; "));
});

test("a duplicate shot number is reported", () => {
  const text = GOOD + "1,1.00,x,y,z,l,li,m,no,a\n";
  assert.ok(app.load(text).problems.some((p) => p.indexOf("duplicate shot number") !== -1));
});

test("a non-numeric duration is reported", () => {
  const text = GOOD.replace("2,2.40", "2,two");
  assert.ok(app.load(text).problems.some((p) => p.indexOf("positive number") !== -1));
});

test("an empty acceptance check is reported", () => {
  const text = GOOD.replace('"the print stays sharp"', '""');
  assert.ok(app.load(text).problems.some((p) => p.indexOf("acceptance is empty") !== -1));
});

test("an unknown must_keep value is reported", () => {
  const text = GOOD.replace(",no,", ",maybe,");
  assert.ok(app.load(text).problems.some((p) => p.indexOf("must_keep") !== -1));
});

test("still prompt uses the row and keeps the defaults", () => {
  const row = app.load(GOOD).shots[1];
  const prompt = app.stillPrompt(row);
  assert.ok(prompt.indexOf("a hand turns the paddle") !== -1, prompt);
  assert.ok(prompt.indexOf("above the drum") !== -1, prompt);
  assert.ok(prompt.indexOf("16:9") !== -1, prompt);
});

test("video prompt adds headroom and names the slot", () => {
  const row = app.load(GOOD).shots[1];
  const prompt = app.videoPrompt(row);
  assert.ok(prompt.indexOf("Duration: 2.7s") !== -1, prompt);
  assert.ok(prompt.indexOf("slot 2.40s") !== -1, prompt);
  assert.ok(prompt.indexOf("Animate this frame. A hand turns") === 0, prompt);
});

test("empty input does not throw", () => {
  const result = app.load("");
  assert.strictEqual(result.shots.length, 0);
  assert.ok(result.problems.indexOf("no shot rows") !== -1);
});

console.log("\n" + passed + " passed");

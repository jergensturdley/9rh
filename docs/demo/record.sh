#!/bin/sh
# Record the README terminal captures against the mock backend.
# Uses a throwaway HOME and a tiny demo project; no real keys or endpoints.
#
#   sh docs/demo/record.sh <out-dir>
#
# Then render each capture with docs/demo/render.mjs.
set -eu
REPO=$(cd "$(dirname "$0")/../.." && pwd)
OUT=${1:?usage: record.sh <out-dir>}
DEMO_HOME=/tmp/demo-home
APP=/tmp/demo-app
PORT=4891
mkdir -p "$OUT"
rm -rf "$DEMO_HOME" "$APP"
mkdir -p "$DEMO_HOME" "$APP/test"

# Demo project: a todo CLI with tests for a `done` command it does not have yet.
cat > "$APP/package.json" <<'EOF'
{ "name": "demo-app", "type": "module", "scripts": { "test": "node --test" } }
EOF
cat > "$APP/todo.js" <<'EOF'
#!/usr/bin/env node
// Minimal todo CLI: node todo.js add "text" | list
import fs from "node:fs";

const FILE = new URL("./todos.json", import.meta.url);
const load = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : []);
const save = (todos) => fs.writeFileSync(FILE, JSON.stringify(todos, null, 2));

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "add") save([...load(), { text: rest.join(" ") }]);
if (cmd === "list") load().forEach((t, i) => console.log(`${i + 1}. ${t.text}`));
EOF
cat > "$APP/test/todo.test.js" <<'EOF'
import test from "node:test";
import assert from "node:assert";
import { markDone } from "../todo.js";

test("marks a todo done", () => {
  assert.equal(markDone([{ text: "a", done: false }], 1)[0].done, true);
});
test("rejects zero", () => assert.throws(() => markDone([{ text: "a" }], 0)));
test("rejects out of range", () => assert.throws(() => markDone([{ text: "a" }], 2)));
EOF
printf '# demo-app\n\nA tiny todo CLI.\n' > "$APP/README.md"
(cd "$APP" && git init -q && git add -A && git -c user.name=demo -c user.email=demo@example.com commit -qm init)

node "$REPO/docs/demo/mock-openai.mjs" "$PORT" &
MOCK=$!
trap 'kill $MOCK 2>/dev/null || true' EXIT
sleep 1

run() { # run <capture> <cols> <rows> <args...>  (stdin = keystrokes)
  cap=$1 cols=$2 rows=$3; shift 3
  (cd "$APP" && env -i PATH="$PATH" HOME="$DEMO_HOME" TERM=xterm-256color COLORTERM=truecolor \
    OPENAI_API_KEY=sk-demo OPENAI_BASE_URL="http://127.0.0.1:$PORT/v1" \
    script -q "$OUT/$cap" sh -c "stty cols $cols rows $rows; exec node '$REPO/dist/index.js' $*" >/dev/null)
}

# 1. One-shot task: tool calls, receipts digest, summary.
run task.raw 110 44 "-m kr/claude-sonnet-4.5 'add a done command to the todo CLI'" < /dev/null

# 2. REPL: the /switch model picker (one column per provider). The REPL is
#    killed while the picker is open so the capture ends on that frame.
(sleep 4; printf '/switch'; sleep 0.5; printf '\r'; sleep 2; printf '\033[C'; sleep 1; printf '\033[B'; sleep 3) \
  | run picker.raw 100 26 "--repl -m kr/claude-sonnet-4.5" &
REC=$!
sleep 8
pkill -f "dist/index.js --repl" || true
wait $REC 2>/dev/null || true
echo "captures in $OUT"

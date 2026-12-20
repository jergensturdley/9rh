#!/usr/bin/env node
// Tiny OpenAI-compatible mock used to record the README screenshots.
// It serves /v1/models and a scripted, streaming /v1/chat/completions
// conversation (list -> read -> write -> test -> summary). No real model,
// no network, no keys.
//
//   node docs/demo/mock-openai.mjs [port]   (default 4891)
import http from "node:http";

const PORT = Number(process.argv[2] ?? 4891);
const MODELS = [
  "kr/claude-sonnet-4.5",
  "kr/claude-haiku-4.5",
  "kr/gpt-5-codex",
  "or/qwen3-coder",
  "or/deepseek-v3.1",
  "or/kimi-k2",
  "ollama/qwen2.5-coder:14b",
  "ollama/llama3.1:8b",
];

const FIXED = `#!/usr/bin/env node
// Minimal todo CLI: node todo.js add "text" | list | done <n>
import fs from "node:fs";

const FILE = new URL("./todos.json", import.meta.url);
const load = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : []);
const save = (todos) => fs.writeFileSync(FILE, JSON.stringify(todos, null, 2));

export function markDone(todos, n) {
  const i = Number(n) - 1;
  if (!Number.isInteger(i) || i < 0 || i >= todos.length) {
    throw new Error(\`no todo #\${n}\`);
  }
  todos[i].done = true;
  return todos;
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "add") save([...load(), { text: rest.join(" "), done: false }]);
if (cmd === "done") save(markDone(load(), rest[0]));
if (cmd === "list") load().forEach((t, i) => console.log(\`\${i + 1}. [\${t.done ? "x" : " "}] \${t.text}\`));
`;

// One step per assistant turn, picked by how many tool results came back.
const STEPS = [
  { say: "I'll look at the project layout first.", tool: ["list_files", { path: "." }] },
  { say: "Reading the CLI to see how commands are dispatched.", tool: ["read_file", { path: "todo.js" }] },
  { say: "Adding a `done <n>` command with bounds checking.", tool: ["write_file", { path: "todo.js", content: FIXED }] },
  { say: "Running the test suite.", tool: ["run_bash", { command: "node --test" }] },
  {
    say:
      "Added `node todo.js done <n>`. It marks the n-th todo complete and rejects out-of-range numbers; " +
      "`list` now shows `[x]` for finished items. All 3 tests pass.",
  },
];

function chunk(res, delta, finish = null) {
  res.write(
    `data: ${JSON.stringify({
      id: "chatcmpl-demo",
      object: "chat.completion.chunk",
      created: 1766000000,
      model: "kr/claude-sonnet-4.5",
      choices: [{ index: 0, delta, finish_reason: finish }],
    })}\n\n`,
  );
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function streamStep(res, step, n) {
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
  await sleep(500); // look like a real model's time to first token
  chunk(res, { role: "assistant", content: "" });
  for (const word of step.say.split(/(?<= )/)) {
    chunk(res, { content: word });
    await sleep(30);
  }
  if (step.tool) {
    const [name, args] = step.tool;
    chunk(res, {
      tool_calls: [
        { index: 0, id: `call_${n}`, type: "function", function: { name, arguments: JSON.stringify(args) } },
      ],
    });
    chunk(res, {}, "tool_calls");
  } else {
    chunk(res, {}, "stop");
  }
  res.write(
    `data: ${JSON.stringify({
      id: "chatcmpl-demo",
      object: "chat.completion.chunk",
      created: 1766000000,
      model: "kr/claude-sonnet-4.5",
      choices: [],
      usage: { prompt_tokens: 2100 + n * 900, completion_tokens: 120 + n * 60, total_tokens: 2220 + n * 960 },
    })}\n\n`,
  );
  res.end("data: [DONE]\n\n");
}

http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", async () => {
      if (req.url.endsWith("/models")) {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ object: "list", data: MODELS.map((id) => ({ id, object: "model", owned_by: id.split("/")[0] })) }));
        return;
      }
      if (req.url.endsWith("/chat/completions")) {
        const msg = JSON.parse(body || "{}");
        const n = (msg.messages ?? []).filter((m) => m.role === "tool").length;
        if (msg.stream === false || msg.stream === undefined) {
          res.writeHead(200, { "content-type": "application/json" });
          res.end(
            JSON.stringify({
              id: "chatcmpl-demo",
              object: "chat.completion",
              model: "kr/claude-sonnet-4.5",
              choices: [{ index: 0, message: { role: "assistant", content: "ok" }, finish_reason: "stop" }],
              usage: { prompt_tokens: 10, completion_tokens: 1, total_tokens: 11 },
            }),
          );
          return;
        }
        await streamStep(res, STEPS[Math.min(n, STEPS.length - 1)], n);
        return;
      }
      res.writeHead(404).end();
    });
  })
  .listen(PORT, "127.0.0.1", () => console.error(`mock OpenAI on http://127.0.0.1:${PORT}/v1`));

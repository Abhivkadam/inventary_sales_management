const { spawn } = require("child_process");
const path = require("path");

const BRIDGE = path.join(__dirname, "python", "bridge.py");
// Windows usually has `python`; macOS/Linux usually have `python3`. Override with PYTHON_BIN.
const PYTHON = process.env.PYTHON_BIN || (process.platform === "win32" ? "python" : "python3");

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function runOnce(action, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(PYTHON, [BRIDGE], { cwd: path.dirname(BRIDGE) });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) =>
      reject(new ApiError(`Could not start Python (${PYTHON}): ${e.message}. Set PYTHON_BIN to your Python command.`, 500))
    );
    child.on("close", () => {
      let reply;
      try {
        reply = JSON.parse(out);
      } catch {
        return reject(new ApiError(`Python bridge failed: ${err.trim() || out.trim() || "no output"}`, 500));
      }
      if (reply.ok) return resolve(reply.data);
      const status = reply.kind === "validation" ? 400 : reply.kind === "not_found" ? 404 : 500;
      reject(new ApiError(reply.error, status));
    });
    child.stdin.end(JSON.stringify({ action, args }));
  });
}

// Run Python calls one at a time so two simultaneous sales can never read the same stock level.
let queue = Promise.resolve();
function callPython(action, args = {}) {
  const result = queue.then(() => runOnce(action, args));
  queue = result.catch(() => {});
  return result;
}

module.exports = { callPython, ApiError };

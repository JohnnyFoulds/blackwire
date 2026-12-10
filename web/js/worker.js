/* BLACKWIRE Pyodide Web Worker (NumPy only — zero scikit-learn bloat!) */

const PYODIDE_BASE = "https://cdn.jsdelivr.net/pyodide/v0.27.4/full/";

let pyodide = null;
let readyPromise = null;

function progress(pct, text) {
  self.postMessage({ type: "progress", pct, text });
}

async function boot() {
  progress(15, "Loading WebAssembly Python runtime...");
  importScripts(`${PYODIDE_BASE}pyodide.js`);
  const [py, bundleRes] = await Promise.all([
    loadPyodide({ indexURL: PYODIDE_BASE }),
    fetch("../py_bundle.json"),
  ]);
  pyodide = py;

  progress(55, "Loading NumPy simulation kernel...");
  await pyodide.loadPackage(["numpy"]);

  progress(82, "Mounting BLACKWIRE simulation modules...");
  const bundle = await bundleRes.json();
  pyodide.FS.mkdirTree("/app/blackwire");
  for (const [relPath, source] of Object.entries(bundle.files)) {
    const fullPath = `/app/${relPath}`;
    const dir = fullPath.slice(0, fullPath.lastIndexOf("/"));
    pyodide.FS.mkdirTree(dir);
    pyodide.FS.writeFile(fullPath, source, { encoding: "utf8" });
  }

  await pyodide.runPythonAsync(`
import sys
if "/app" not in sys.path:
    sys.path.insert(0, "/app")
import blackwire.api as bw_api
`);
  progress(100, "Meridian Grid Online.");
}

self.onmessage = async (event) => {
  const { id, method, arg } = event.data || {};
  try {
    if (!readyPromise) readyPromise = boot();
    await readyPromise;

    if (method === "boot") {
      self.postMessage({ id, ok: true });
      return;
    }

    pyodide.globals.set("_arg_json", typeof arg === "string" ? arg : JSON.stringify(arg ?? {}));
    let raw;
    if (method === "new_game") {
      raw = pyodide.runPython("bw_api.new_game(_arg_json)");
    } else if (method === "command") {
      raw = pyodide.runPython("bw_api.command(_arg_json)");
    } else if (method === "save") {
      raw = pyodide.runPython("bw_api.save()");
    } else if (method === "load") {
      raw = pyodide.runPython("bw_api.load(_arg_json)");
    } else {
      throw new Error(`Unknown worker method: ${method}`);
    }
    self.postMessage({ id, ok: true, data: JSON.parse(raw) });
  } catch (err) {
    self.postMessage({ id, ok: false, error: err?.message || String(err) });
  }
};

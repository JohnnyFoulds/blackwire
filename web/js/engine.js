/** Promise wrapper around the BLACKWIRE Pyodide Web Worker. */

export class EngineClient {
  constructor(onProgress) {
    this.onProgress = onProgress;
    this.worker = new Worker("js/worker.js");
    this.nextId = 1;
    this.pending = new Map();

    this.worker.onmessage = (event) => {
      const msg = event.data;
      if (msg?.type === "progress") {
        if (this.onProgress) this.onProgress(msg.pct, msg.text);
        return;
      }
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      if (msg.ok) entry.resolve(msg.data);
      else entry.reject(new Error(msg.error || "Engine error"));
    };

    this.worker.onerror = (err) => {
      for (const entry of this.pending.values()) {
        entry.reject(new Error(err.message || "Worker crashed"));
      }
      this.pending.clear();
    };
  }

  _call(method, arg) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ id, method, arg });
    });
  }

  boot() {
    return this._call("boot", {});
  }

  newGame(config) {
    return this._call("new_game", config);
  }

  command(cmd) {
    return this._call("command", cmd);
  }

  save() {
    return this._call("save", {});
  }

  load(saveObj) {
    return this._call("load", saveObj);
  }
}

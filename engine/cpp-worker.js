// Compiles and runs one C++ program per message with Clang 8 (wasm-clang, Apache 2.0).
importScripts('wasm-clang.js');
let bins, api, out = '';
const strip = s => s.replace(/\x1b\[[0-9;]*m/g, '');
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function boot() {
  const a = new API({ hostWrite: s => { out += s }, compileStreaming: n => WebAssembly.compile(bins[n]), readBuffer: async () => null });
  a.hostLog = () => {}; a.hostLogAsync = (m, p) => p;
  a.untar = async m => { await m.ready; for (const e of bins.sysroot) e.d ? m.addDirectory(e.d) : m.addFile(e.f, e.b != null ? b64(e.b) : e.t) };
  a.ready = a.memfs.ready.then(() => a.untar(a.memfs));
  await a.ready; api = a;
}
let n = 0;
onmessage = async ({ data }) => {
  if (data.bins) { bins = data.bins; try { await boot(); await api.getModule('clang'); await api.getModule('lld'); postMessage({ ready: 1 }) } catch (e) { postMessage({ fail: String(e) }) } return }
  const id = ++n, obj = id + '.o', wasm = id + '.wasm', r = { runs: [] };
  try {
    out = '';
    try {
      await api.compile({ input: 'main' + id + '.cpp', contents: unescape(encodeURIComponent(data.code)), obj });
      out = ''; await api.link(obj, wasm);
    } catch (e) { r.error = strip(out).replaceAll('main' + id + '.cpp', 'line').replace(/^Error: process.*$/m, '').trim() || String(e); postMessage(r); return }
    const mod = await WebAssembly.compile(api.memfs.getFileContents(wasm).slice());
    for (const input of data.inputs) {
      out = ''; api.memfs.setStdinStr(input); postMessage({ started: r.runs.length });
      try { await api.run(mod, wasm); r.runs.push({ out: strip(out).replace(/\n$/, '') }) }
      catch (e) { r.runs.push({ out: strip(out).replace(/Error: [^]*$/, ''), crash: e.code != null ? 'exit code ' + e.code : e.message }) }
    }
    postMessage(r);
  } catch (e) { postMessage({ error: String(e), runs: r.runs }) }
};

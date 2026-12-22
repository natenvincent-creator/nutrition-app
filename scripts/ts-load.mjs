// Charge un module TypeScript de l'appli dans Node (transpilation à la volée, modules natifs remplacés par des bouchons).
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const cache = new Map();
export function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const src = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText;
  const mod = { exports: {} }; cache.set(file, mod);
  const req = (id) => {
    if (id.startsWith('.')) { const b = path.resolve(path.dirname(file), id); for (const e of ['.ts', '.tsx', '/index.ts']) if (existsSync(b + e)) return load(b + e); }
    const stub = () => Promise.resolve(null);
    return new Proxy({}, { get: (_, k) => (k === '__esModule' ? true : k === 'default' ? new Proxy({}, { get: () => stub }) : stub) });
  };
  vm.runInNewContext(src, { module: mod, exports: mod.exports, require: req, console, Math, Date, Object, Array, JSON, String, Number });
  return mod.exports;
}

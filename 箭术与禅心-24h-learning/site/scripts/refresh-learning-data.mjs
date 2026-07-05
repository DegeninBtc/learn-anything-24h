import { readFile, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse } from "csv-parse/sync";
import { marked } from "marked";

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const siteDir = resolve(scriptsDir, "..");
const projectRoot = resolve(siteDir, "..");
const dataPath = resolve(siteDir, "src", "learningData.js");
const moduleUrl = `${pathToFileURL(dataPath).href}?refresh=${Date.now()}`;
const { learningData } = await import(moduleUrl);

marked.setOptions({ gfm: true, breaks: false });

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function csvToTable(rows) {
  if (!rows.length) return "<p>暂无数据</p>";
  const columns = Object.keys(rows[0]);
  const head = `<thead><tr>${columns.map((column) => `<th>${escapeHtml(column)}</th>`).join("")}</tr></thead>`;
  const body = `<tbody>${rows.map((row) => (
    `<tr>${columns.map((column) => `<td>${escapeHtml(row[column])}</td>`).join("")}</tr>`
  )).join("")}</tbody>`;
  return `<table>${head}${body}</table>`;
}

const databases = {};
const modules = [];

for (const module of learningData.modules) {
  const docs = [];
  for (const doc of module.docs) {
    const absolutePath = resolve(projectRoot, ...doc.path.split("/"));
    const source = await readFile(absolutePath, "utf8");
    const extension = extname(doc.path).toLowerCase();

    if (extension === ".csv") {
      const rows = parse(source, { columns: true, skip_empty_lines: true, bom: true, relax_quotes: true });
      const databaseKey = doc.path.split("/").pop().replace(/\.csv$/i, "");
      databases[databaseKey] = rows;
      docs.push({ ...doc, kind: "table", html: csvToTable(rows) });
    } else {
      docs.push({ ...doc, kind: "article", html: marked.parse(source) });
    }
  }
  modules.push({ ...module, docs });
}

const refreshed = {
  ...learningData,
  modules,
  databases: { ...learningData.databases, ...databases },
};

await writeFile(dataPath, `export const learningData = ${JSON.stringify(refreshed, null, 2)};\n`, "utf8");
console.log(`Refreshed ${modules.reduce((sum, module) => sum + module.docs.length, 0)} documents and ${Object.keys(databases).length} databases.`);

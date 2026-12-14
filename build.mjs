import { buildSync } from "esbuild";
import fs from "node:fs";
const read = (p) => fs.readFileSync(p, "utf8");
const html = read("web/template.html");
const icons = Object.fromEntries(
  [
    ...new Set(
      [...html.matchAll(/data-icon="([^"]+)"/g)]
        .map((m) => m[1])
        .concat(
          "undo-2 redo-2 bold italic strikethrough list list-ordered quote file-code table-2 plus trash-2".split(
            " ",
          ),
        ),
    ),
  ].map((n) => [n, read("node_modules/lucide-static/icons/" + n + ".svg")]),
);
const res = buildSync({
  entryPoints: ["web/editor.js"],
  bundle: true,
  minify: true,
  write: false,
  metafile: true,
  define: {
    __SAMPLE__: JSON.stringify(read("Welcome.navo")),
    __ICONS__: JSON.stringify(icons),
  },
});
const bundle = res.outputFiles[0].text;
const deps = new Set(["node_modules/lucide-static"]);
for (const f of Object.keys(res.metafile.inputs))
  if (f.startsWith("node_modules/")) {
    let p = f.slice(0, f.lastIndexOf("/"));
    while (p.includes("/") && !fs.existsSync(p + "/package.json"))
      p = p.slice(0, p.lastIndexOf("/"));
    deps.add(p);
  }
let credits = "";
for (const dep of deps) {
  const license = fs.readdirSync(dep).find((n) => /^licen[cs]e/i.test(n));
  if (license) credits += dep + "\n" + read(dep + "/" + license) + "\n";
}
credits += read("web/THIRD-PARTY.txt");
fs.writeFileSync("THIRD-PARTY.txt", credits);
const result = html.replace("/*BUNDLE*/", () =>
  ("/*" + credits.replaceAll("*/", "* /") + "*/\n" + bundle).replace(
    /<\/script/gi,
    "<\\/script",
  ),
);
fs.writeFileSync("dist/Navo-Studio-0.6.html", result);
fs.writeFileSync("desktop/studio.html", result);

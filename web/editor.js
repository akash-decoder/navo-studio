import { EditorState } from "@tiptap/pm/state";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { TableKit } from "@tiptap/extension-table";
import MarkdownIt from "markdown-it";
import { parse, markdown } from "../sdk/dist/index.js";
import { openWord, word } from "./word.js";
const $ = (id) => document.getElementById(id);
const sample = __SAMPLE__,
  icons = __ICONS__;
for (const tag of document.querySelectorAll("[data-icon]"))
  tag.outerHTML = icons[tag.dataset.icon];
let raw = "",
  name = "",
  mode = "",
  dirty = false,
  handle = null,
  original = null,
  desktop = null,
  advanced = false,
  toastTimer,
  changed = 0,
  busy = false,
  example = false;
const md = new MarkdownIt({ html: false, linkify: false });
md.renderer.rules.image = (tokens, i) => md.utils.escapeHtml(tokens[i].content);
const icon = (id, title, fn) => {
  const b = document.createElement("button");
  b.id = "btn-" + id;
  b.title = title;
  b.setAttribute("aria-label", title);
  b.innerHTML = icons[id];
  b.onmousedown = (e) => e.preventDefault();
  b.onclick = fn;
  $("tools").append(b);
  return b;
};
function toast(msg) {
  $("toast").textContent = msg;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 4700);
}
const editor = new Editor({
  element: $("editor"),
  extensions: [
    StarterKit.configure({ link: { openOnClick: false, autolink: false } }),
    TableKit.configure({ table: { resizable: false } }),
    Markdown,
  ],
  editorProps: {
    attributes: { "aria-label": "Document", spellcheck: "true" },
    handlePaste(view, event) {
      const text = event.clipboardData.getData("text/plain");
      if (!text) return false;
      event.preventDefault();
      view.dispatch(view.state.tr.insertText(text));
      return true;
    },
  },
  onUpdate: ({ editor: e }) => {
    raw = e.getMarkdown();
    edit();
  },
  onSelectionUpdate: () => sync(),
});
function sync() {
  if (!$("style")) return;
  $("style").value = String(
    [1, 2, 3].find((n) => editor.isActive("heading", { level: n })) || 0,
  );
  for (const [id, mark] of Object.entries({
    bold: "bold",
    italic: "italic",
    strikethrough: "strike",
    list: "bulletList",
    "list-ordered": "orderedList",
    quote: "blockquote",
    "file-code": "codeBlock",
  }))
    $("btn-" + id)?.classList.toggle("on", editor.isActive(mark));
}
const sep = () => {
  const el = document.createElement("div");
  el.className = "bar";
  $("tools").append(el);
};
const action = (id, label, fn) =>
  icon(id, label, () => {
    fn(editor.chain().focus()).run();
    sync();
  });
action("undo-2", "Undo", (c) => c.undo());
action("redo-2", "Redo", (c) => c.redo());
sep();
$("tools").insertAdjacentHTML(
  "beforeend",
  '<select id="style" aria-label="Paragraph style"><option value="0">Normal text</option><option value="1">Title</option><option value="2">Heading 1</option><option value="3">Heading 2</option></select>',
);
$("style").onchange = (e) => {
  const n = +e.target.value,
    c = editor.chain().focus();
  (n ? c.setHeading({ level: n }) : c.setParagraph()).run();
};
sep();
action("bold", "Bold", (c) => c.toggleBold());
action("italic", "Italic", (c) => c.toggleItalic());
action("strikethrough", "Strike", (c) => c.toggleStrike());
sep();
action("list", "Bulleted list", (c) => c.toggleBulletList());
action("list-ordered", "Numbered list", (c) => c.toggleOrderedList());
action("quote", "Quotation", (c) => c.toggleBlockquote());
action("file-code", "Code block", (c) => c.toggleCodeBlock());
sep();
action("table-2", "Insert table", (c) =>
  c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }),
);
action("plus", "Add table row", (c) => c.addRowAfter());
action("trash-2", "Delete table row", (c) => c.deleteRow());
function html() {
  const doc = parse(raw);
  return md.render(markdown(doc));
}
function update() {
  $("state").textContent = dirty
    ? "Unsaved changes"
    : example
      ? "Example"
      : handle || desktop
        ? "Saved"
        : "Local copy";
  document.title = (dirty ? "* " : "") + name + " | Navo";
  $("filename").textContent = name;
  $("count").textContent =
    (raw.trim().match(/[\p{L}\p{N}]+/gu) || []).length + " words";
  const root = $("outline");
  root.replaceChildren();
  try {
    const doc = parse(raw);
    $("validation").textContent = doc.sections.length + " sections";
    $("notice").textContent = advanced
      ? "Structured document · edit in Source"
      : "Local document";
    let from = 0;
    for (const [i, s] of doc.sections.entries()) {
      const title = s.body.split("\n")[0],
        txt = title.replace(/^#+\s*/, "");
      const pos = raw.indexOf(title, from);
      from = pos + title.length;
      const btn = document.createElement("button");
      btn.textContent = txt.slice(0, 65) || s.id;
      if (title.startsWith("##")) btn.style.paddingLeft = "18px";
      btn.onclick = () => {
        if (mode === "source") {
          $("code").focus();
          $("code").setSelectionRange(pos, pos + title.length);
          $("code").scrollTop = raw.slice(0, pos).split("\n").length * 23 - 80;
        } else {
          const t = [
            ...$(mode === "write" ? "editor" : "viewer").querySelectorAll(
              "h1,h2,h3,h4,h5,h6",
            ),
          ].find((x) => x.textContent === txt);
          if (t) t.scrollIntoView({ block: "start" });
          else $("scroll").scrollTop = 0;
        }
        if (innerWidth < 741) $("sidebar").hidden = true;
      };
      root.append(btn);
    }
  } catch (e) {
    $("validation").textContent = "";
    $("notice").textContent = raw.trim() ? e.message : "Blank document";
  }
}
function edit() {
  dirty = true;
  changed++;
  advanced = special(raw);
  update();
  sync();
}
function special(s) {
  return (
    /^\uFEFF?<!--(?:a2 | @(?:navo|aidoc) )/.test(s) ||
    /!\[[^\]]*\]\(|<!--|^---\r?\n|^\[.+?\]:|^ {4}\S|<[A-Za-z]+[ >]/m.test(s)
  );
}
$("code").oninput = () => {
  raw = $("code").value;
  edit();
};
function switchMode(next) {
  if (next === mode) return;
  if (next === "write" && advanced) {
    toast("Use Source to preserve annotations or embedded markup.");
    return;
  }
  try {
    if (next === "read") $("viewer").innerHTML = raw.trim() ? html() : "";
    if (next === "source") $("code").value = raw;
    if (next === "write") {
      editor.commands.setContent(raw.trim() ? md.render(raw) : "", {
        emitUpdate: false,
      });
      editor.view.updateState(
        EditorState.create({
          doc: editor.state.doc,
          plugins: editor.state.plugins,
        }),
      );
      sync();
    }
  } catch (e) {
    toast(e.message);
    return;
  }
  mode = next;
  for (const [id, view] of [
    ["read", "viewer"],
    ["write", "editor"],
    ["source", "code"],
  ]) {
    $(id).classList.toggle("on", next === id);
    $(view).hidden = next !== id;
  }
  $("tools").hidden = next !== "write";
  $("scroll").scrollTop = 0;
}
for (const id of ["read", "write", "source"])
  $(id).onclick = () => switchMode(id);
$("sidebar").hidden = innerWidth < 741;
matchMedia("(max-width:740px)").addEventListener(
  "change",
  (e) => ($("sidebar").hidden = e.matches),
);
$("toggle").onclick = () => ($("sidebar").hidden = !$("sidebar").hidden);
function load(text, title, opts = {}) {
  raw = text;
  name = title;
  original = opts.original ?? text;
  handle = opts.handle || null;
  desktop = opts.desktop || null;
  dirty = !!opts.imported;
  example = !!opts.example;
  changed++;
  mode = "";
  advanced = special(raw);
  // Reset editor history, so undo cannot expose a previous document.
  editor.commands.setContent("", { emitUpdate: false });
  switchMode(advanced ? "source" : "write");
  if (!mode) switchMode("source");
  update();
}
const ask = () => !busy && (!dirty || confirm("Discard unsaved changes?"));
$("new").onclick = () => {
  if (ask()) {
    load("", "Untitled.navo");
    editor.commands.focus();
  }
};
$("sample").onclick = () => {
  if (ask()) load(sample, "Welcome.navo", { example: true });
};
const opts = {
  types: [
    { description: "Navo document", accept: { "text/plain": [".navo"] } },
  ],
};
const basename = () => name.replace(/\.(navo|md|txt|aidoc|docx)$/i, "");
async function openFile(f, h = null) {
  if (!f) return;
  if (f.size > 16 * 1024 * 1024)
    throw Error("Choose a file smaller than 16 MiB.");
  const docx = /\.docx$/i.test(f.name);
  if (!/\.(md|navo|docx|txt|aidoc)$/i.test(f.name))
    throw Error("Choose .navo, .md, .docx or .txt.");
  const s = docx
    ? await openWord(f)
    : new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        await f.arrayBuffer(),
      );
  load(s, f.name, {
    handle: /\.navo$/i.test(f.name) ? h : null,
    imported: docx,
  });
  if (docx)
    toast(
      "Word text imported. Original formatting and images are not included.",
    );
}
const error = (e) => {
  if (e.name !== "AbortError") toast(e.message || String(e));
};
$("open").onclick = async () => {
  if (!ask()) return;
  try {
    if (!window.showOpenFilePicker) {
      $("picker").click();
      return;
    }
    const [h] = await showOpenFilePicker({
      types: [
        {
          description: "Documents",
          accept: {
            "text/plain": [".navo", ".md", ".txt", ".aidoc"],
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
              [".docx"],
          },
        },
      ],
    });
    await openFile(await h.getFile(), h);
  } catch (e) {
    if (
      e.name === "SecurityError" ||
      e.name === "NotAllowedError" ||
      e.name === "TypeError"
    )
      $("picker").click();
    else error(e);
  }
};
$("picker").onchange = async (e) => {
  try {
    await openFile(e.target.files[0]);
  } catch (err) {
    error(err);
  }
  e.target.value = "";
};
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener(
  "drop",
  async (e) => {
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files.length && ask())
      try {
        await openFile(e.dataTransfer.files[0]);
      } catch (err) {
        error(err);
      }
  },
  true,
);
function download(content, ext, filename = basename()) {
  const f =
    content instanceof Blob
      ? content
      : new Blob([content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(f);
  a.download = filename + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  toast("Download requested · " + a.download);
}
const key = location.hash.match(/^#desktop=([\da-f]{64})$/)?.[1];
async function api(route, params = {}) {
  const res = await fetch("/" + route, {
    ...params,
    headers: { "X-Navo": key, ...params.headers },
  });
  if (!res.ok) throw Error(await res.text());
  return res;
}
async function save(as = false) {
  if (busy) return;
  busy = true;
  const value = raw,
    version = changed;
  try {
    if (!as && desktop) {
      const response = await api("save", {
        method: "POST",
        body: new TextEncoder().encode(value),
        headers: { "X-Revision": desktop },
      });
      desktop = await response.text();
    } else {
      const replacing = !as && handle;
      if (!replacing && !window.showSaveFilePicker) {
        const label = prompt("Name your Navo file", basename());
        if (!label?.trim()) return;
        const downloadName = label.trim().replace(/\.navo$/i, "");
        download(value, ".navo", downloadName);
        return;
      }
      const h = replacing
        ? handle
        : await showSaveFilePicker({
            ...opts,
            suggestedName: basename() + ".navo",
          });
      if (!/\.navo$/i.test(h.name))
        throw Error("Use the .navo extension when saving.");
      if (replacing) {
        const f = await h.getFile();
        const before = new TextDecoder("utf-8", { ignoreBOM: true }).decode(
          await f.arrayBuffer(),
        );
        if (before !== original)
          throw Error(
            "File changed outside Navo. Use Save as to keep both versions.",
          );
      }
      const w = await h.createWritable();
      await w.write(new TextEncoder().encode(value));
      await w.close();
      handle = h;
      name = h.name;
      desktop = null;
    }
    example = false;
    original = value;
    dirty = changed !== version;
    update();
    toast("Saved " + name);
  } catch (e) {
    error(e);
    if (e.name !== "AbortError")
      $("notice").textContent = "File → Download a copy is available.";
  } finally {
    busy = false;
  }
}
$("save").onclick = () => save();
$("as").onclick = () => save(true);
$("copy").onclick = () => download(raw, ".navo");
function printReady() {
  $("print").innerHTML = html();
}
for (const id of ["pdf", "printbtn", "word", "md", "text"])
  $(id).onclick = async () => {
    try {
      printReady();
      if (id === "word") download(await word($("print")), ".docx");
      else if (id === "md") download(markdown(parse(raw)), ".md");
      else if (id === "text")
        download(
          [...$("print").children].map((x) => x.textContent).join("\n\n"),
          ".txt",
        );
      else window.print();
    } catch (e) {
      error(e);
    }
  };
window.onbeforeprint = () => {
  try {
    printReady();
  } catch {
    $("print").textContent = "Document error. Check Source before printing.";
  }
};
document.addEventListener("click", (e) => {
  if (e.target.closest("a")) e.preventDefault();
  for (const m of document.querySelectorAll("details"))
    if (!m.contains(e.target) || e.target.closest("button")) m.open = false;
});
window.onbeforeunload = (e) => {
  if (dirty || busy) {
    e.preventDefault();
    e.returnValue = "";
  }
};
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape")
    for (const m of document.querySelectorAll("details")) m.open = false;
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  if (k === "s") {
    e.preventDefault();
    save(e.shiftKey);
  }
  if (k === "o") {
    e.preventDefault();
    $("open").click();
  }
  if (k === "p") {
    e.preventDefault();
    $("pdf").click();
  }
});
if (key && location.hostname === "127.0.0.1") {
  api("file")
    .then((x) => x.json())
    .then((f) => {
      if (f.name) load(f.text, f.name, { desktop: f.rev });
      else load(sample, "Welcome.navo", { example: true });
      setInterval(
        () =>
          api("ping").catch(
            () =>
              ($("notice").textContent =
                "Desktop session ended. Save as a copy."),
          ),
        30000,
      );
    })
    .catch((e) => {
      load("", "Untitled.navo");
      error(e);
    });
} else load(sample, "Welcome.navo", { example: true });

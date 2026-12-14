import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
} from "docx";
import mammoth from "mammoth/mammoth.browser.min.js";
export async function openWord(file) {
  const { value } = await mammoth.extractRawText({
    arrayBuffer: await file.arrayBuffer(),
  });
  return value.trim();
}
function runs(node, opts = {}) {
  if (node.nodeType === 3)
    return [new TextRun({ ...opts, text: node.textContent })];
  const tag = node.tagName;
  if (tag === "BR") return [new TextRun({ break: 1 })];
  const style = { ...opts };
  if (["STRONG", "B", "TH"].includes(tag)) style.bold = true;
  if (["EM", "I"].includes(tag)) style.italics = true;
  if (tag === "S") style.strike = true;
  if (tag === "CODE") style.font = "Consolas";
  return [...node.childNodes].flatMap((n) => runs(n, style));
}
function convert(node) {
  const t = node.tagName;
  if (t === "TABLE") {
    const rows = [...node.rows].map(
      (r) =>
        new TableRow({
          children: [...r.cells].map(
            (c) =>
              new TableCell({
                children: [new Paragraph({ children: runs(c) })],
              }),
          ),
        }),
    );
    return [
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }),
    ];
  }
  if (t === "UL" || t === "OL")
    return [...node.children].map(
      (li, i) =>
        new Paragraph({
          children: [
            new TextRun(t === "OL" ? String(i + 1) + ". " : "• "),
            ...runs(li),
          ],
          indent: { left: 360 },
        }),
    );
  if (t === "PRE")
    return node.textContent
      .split("\n")
      .map(
        (s) =>
          new Paragraph({
            children: [new TextRun({ font: "Consolas", text: s })],
          }),
      );
  if (t === "BLOCKQUOTE")
    return [...node.children].map(
      (x) =>
        new Paragraph({
          children: runs(x, { italics: true }),
          indent: { left: 360 },
        }),
    );
  const heading = /^H[1-6]$/.test(t)
    ? HeadingLevel["HEADING_" + t[1]]
    : undefined;
  return [
    new Paragraph({ heading, children: runs(node), spacing: { after: 160 } }),
  ];
}
export function word(root) {
  const children = [...root.children].flatMap(convert);
  return Packer.toBlob(new Document({ sections: [{ children }] }));
}

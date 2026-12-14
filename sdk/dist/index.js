function check(value, message) { if (!value)
    throw new Error(message); }
const valid = (x) => typeof x === "string" && /^[a-z][a-z0-9_-]{0,63}$/.test(x);
export function validate(doc) {
    check(doc && valid(doc.id) && doc.version === "0.1" && Array.isArray(doc.sections) && doc.sections.length, "Invalid document");
    check(Object.keys(doc).every(k => ["id", "version", "sections"].includes(k)), "Unknown document field");
    const byId = new Map();
    for (const s of doc.sections) {
        check(s && valid(s.id) && !byId.has(s.id), "Invalid or duplicate section ID");
        check(Object.keys(s).every(k => ["id", "body", "kind", "priority", "depends", "source"].includes(k)), "Unknown section field");
        check(typeof s.body === "string" && s.body.trim() && !s.body.includes("\r"), "Empty or invalid section " + s.id);
        check(s.kind === undefined || ["text", "data", "instruction"].includes(s.kind), "Invalid kind");
        check(s.priority === undefined || (Number.isInteger(s.priority) && s.priority >= 0 && s.priority <= 10), "Invalid priority");
        check(s.source === undefined || (typeof s.source === "string" && s.source.trim() && !/[\x00-\x1f\x7f]/.test(s.source)), "Invalid source");
        check(s.depends === undefined || (Array.isArray(s.depends) && s.depends.every(valid) && new Set(s.depends).size === s.depends.length), "Invalid dependency list");
        for (const { line } of structural(s.body.split("\n")))
            check(!/^<!-- @(section|navo)/.test(line), "Reserved directive in section");
        byId.set(s.id, s);
    }
    const seen = new Set(), active = new Set();
    function visit(id) {
        if (seen.has(id))
            return;
        check(!active.has(id), "Dependency cycle at " + id);
        const s = byId.get(id);
        check(s, "Missing dependency " + id);
        active.add(id);
        s.depends?.forEach(visit);
        active.delete(id);
        seen.add(id);
    }
    byId.forEach(s => visit(s.id));
    return doc;
}
function* structural(rows) {
    let fence = "";
    for (const [i, line] of rows.entries()) {
        if (fence) {
            if (new RegExp("^ {0,3}" + fence[0] + "{" + fence.length + ",}[ \\t]*$").test(line))
                fence = "";
            continue;
        }
        const m = line.match(/^ {0,3}(`{3,}|~{3,})/);
        if (m) {
            fence = m[1];
            continue;
        }
        yield { i, line };
    }
    check(!fence, "Unclosed Markdown fence");
}
export function parse(input) {
    const text = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(/^<!-- @aidoc /, "<!-- @navo ");
    const rows = text.replace(/\n$/, "").split("\n");
    const sections = [];
    if (text.startsWith("<!--a2 ")) {
        const first = rows.shift();
        check(first.endsWith(" -->"), "Bad header");
        const header = JSON.parse(first.slice(7, -4));
        check(Array.isArray(header), "Bad metadata");
        const id = header.shift();
        let offset = 0;
        for (const row of header) {
            check(Array.isArray(row) && row.length >= 2 && row.length <= 6 && Number.isInteger(row[0]) && row[0] > 0, "Invalid metadata row");
            if (offset)
                check(rows[offset++] === "", "Missing blank separator");
            const [size, key, ...rest] = row;
            const section = { id: key, body: rows.slice(offset, offset + size).join("\n") };
            rest.forEach((v, i) => { if (v !== null)
                Object.assign(section, { [["priority", "depends", "kind", "source"][i]]: v }); });
            sections.push(section);
            offset += size;
        }
        check(offset === rows.length, "Header line counts changed");
        return validate({ id, version: "0.1", sections });
    }
    const lines = [...structural(rows)];
    if (text.startsWith("<!-- @navo")) {
        const read = (line, name) => {
            const prefix = "<!-- @" + name + " ";
            check(line.startsWith(prefix) && line.endsWith(" -->"), "Malformed " + name);
            const obj = JSON.parse(line.slice(prefix.length, -4));
            check(obj && typeof obj === "object" && !Array.isArray(obj) && !("body" in obj || "sections" in obj), "Invalid metadata");
            return obj;
        };
        const doc = read(rows[0], "navo");
        const marks = lines.filter(x => /^<!-- @(section|navo)/.test(x.line)).slice(1);
        check(marks[0]?.i === 1, "Expected section on line 2");
        marks.forEach(({ i, line }, n) => {
            const body = rows.slice(i + 1, marks[n + 1]?.i ?? rows.length).join("\n").replace(/\n$/, "");
            sections.push({ ...read(line, "section"), body });
        });
        return validate({ ...doc, sections });
    }
    const starts = lines.filter(x => /^ {0,3}#{1,6}[ \t]+.+/.test(x.line)).map(x => x.i);
    if (starts[0] !== 0)
        starts.unshift(0);
    const parents = [];
    starts.forEach((i, n) => {
        const body = rows.slice(i, starts[n + 1] ?? rows.length).join("\n").replace(/^\n+|\n+$/g, "");
        if (!body.trim())
            return;
        const s = { id: "s" + (sections.length + 1), body };
        const level = body.match(/^ {0,3}(#{1,6})[ \t]/)?.[1].length;
        if (level) {
            while (parents.length && parents.at(-1).level >= level)
                parents.pop();
            if (parents.length)
                s.depends = [parents.at(-1).id];
            parents.push({ level, id: s.id });
        }
        sections.push(s);
    });
    return validate({ version: "0.1", id: "imported", sections });
}
export function markdown(doc) { return validate(doc).sections.map(s => s.body).join("\n\n") + "\n"; }
export function serialize(doc) {
    const body = markdown(doc);
    const rows = doc.sections.map(s => {
        const r = [s.body.split("\n").length, s.id, s.priority, s.depends, s.kind, s.source];
        while (r.at(-1) === undefined)
            r.pop();
        return r;
    });
    const meta = JSON.stringify([doc.id, ...rows]).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/--/g, "\\u002d\\u002d");
    return "<!--a2 " + meta + " -->\n" + body;
}
export function context(doc, id) {
    const map = new Map(validate(doc).sections.map(s => [s.id, s]));
    const out = [], seen = new Set();
    function add(key) {
        if (seen.has(key))
            return;
        const s = map.get(key);
        check(s && s.kind !== "instruction", "Missing or excluded section");
        s.depends?.forEach(add);
        seen.add(key);
        out.push(s.body);
    }
    add(id);
    return out.join("\n\n") + "\n";
}

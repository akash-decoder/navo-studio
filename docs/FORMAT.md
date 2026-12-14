# How Navo documents work

Navo Studio is the application. A .navo file is the document it opens. The file is readable text, so you can inspect it in a text editor even if you do not have Studio installed.

## Plain documents

A plain document uses Markdown headings, paragraphs, lists, links, code and simple tables. Save it using UTF-8. Existing .md files can be opened directly. On Windows, if you save from Notepad, select **All files** and check that the filename ends in .navo instead of .navo.txt.

```markdown
# Travel checklist

## Before leaving
- Charge the phone
- Pack the passport

## Arrival
Check the train schedule.
```

In Studio, use **Write** to edit visually, **Read** to see the page, and **Source** to edit the underlying text. Visual editing can normalize spacing and markup. Choose Source for exact formatting. [View a complete example](../Welcome.navo).

## Optional structure

A document can declare stable section IDs and dependencies in HTML comments. The following example uses the readable annotated syntax. The first two lines must be adjacent.

```markdown
<!-- @navo {"version":"0.1","id":"course"} -->
<!-- @section {"id":"setup"} -->
# Setup
Install Python 3.10 or newer.

<!-- @section {"id":"exercise","depends":["setup"]} -->
## First exercise
Run the example script.
```

Here, the exercise needs the setup section. The JavaScript SDK can retrieve both in order with `context(doc, "exercise")`. The schema version in the header and the editor release number are separate. [View an annotated document](../metrics.navo).

The SDK also supports a compact generated header starting with `<!--a2`. It stores section line counts. Use the SDK to regenerate it after changing section lengths. Exporting the visible Markdown removes these annotations. Keep the original .navo file when you need the structure.

## Sharing and privacy

The editor stores text in local files. The Windows launcher starts a temporary document session on your own computer. Sending a .navo file shares its text, metadata and any instructions it contains. Review it before sharing. A section label cannot make a document trusted.

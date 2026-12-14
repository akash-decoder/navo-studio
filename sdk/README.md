# Navo JavaScript and TypeScript SDK

Install this SDK from a local checkout with npm install ./sdk. Requires an ES module environment with ES2022 support. No Python dependency.

```js
import { parse, validate, context, markdown, serialize } from 'navo-local'
const doc = parse('# Studio\n## Keys\nReturn keys by 18:00.')
validate(doc)
console.log(context(doc, 's2'))
console.log(markdown(doc))
console.log(serialize(doc))
```

The TypeScript types Document and Section ship alongside the compiled module. serialize always writes a compact annotated header to preserve structure. markdown exports all bodies, including instruction sections. context resolves prerequisites and refuses marked instructions. Keep the original source for editing. Run Python navo check for authoritative validation, particularly for duplicate JSON keys and Unicode edge cases. This SDK handles documents. Use the separate Node bridge for the Python token optimizer.

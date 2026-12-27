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

The TypeScript types Document and Section ship alongside the compiled module. serialize always writes a compact annotated header to preserve structure. markdown exports all bodies, including instruction sections. context resolves prerequisites and refuses marked instructions. Keep the original source for editing. This SDK handles documents. The earlier Python validator (including checks for duplicate JSON keys and Unicode edge cases) and Python token optimizer with its Node bridge are separate tools, not included in this checkout.

## Reproduce the dependency-aware retrieval example

From the repository root (no installation or network access needed when the checked-in compiled SDK is present), run:

```sh
node --input-type=module <<'JS'
import { readFileSync } from 'node:fs'
import { parse, context, markdown } from './sdk/dist/index.js'

const doc = parse(readFileSync('metrics.navo', 'utf8'))
console.log(context(doc, 'fixture'))
console.log(context(parse(markdown(doc)), 's3'))
JS
```

The annotated fixture retrieves the pairing rule, missing-predictions rule and regression fixture in dependency order. The Markdown export, parsed by the same SDK, retrieves the pairing rule and regression fixture but not the missing-predictions rule. The IDs `fixture` and `s3` refer to the same example in these two representations. This demonstrates preservation of explicit dependencies in this fixture, not a general benchmark of Markdown retrieval or token savings.

To run the SDK's existing offline tests, use `cd sdk && npm test`.

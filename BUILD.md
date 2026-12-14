# Navo Studio 0.6

The app is built from the web and desktop folders using the Navo 0.5 SDK. This is the document editor distribution. The earlier Python tools and integrations are separate and have no required role in the app.

Use Node.js 24 and Go 1.25.5. In this folder run the following from a POSIX shell.

```sh
npm ci
mkdir -p dist
node build.mjs
(cd desktop && go test -buildvcs=false .)
(cd desktop && go build -buildvcs=false -o /tmp/navodev .)
(cd desktop && GOOS=windows GOARCH=amd64 go build -buildvcs=false -trimpath -ldflags="-s -w -H=windowsgui" -o ../dist/Navo.exe .)
node icon.mjs
```

The web build embeds the local editor, SDK, renderer, Word libraries, icons and notices. The Go launcher embeds the same HTML. The last step adds icon resources and version information. The installer scripts only need the executable and an interactive Windows session.

For integration checks, provide Chromium, Python with playwright, python-docx and PyMuPDF and the Linux binary from above. Run NAVO_CHROME=/path/to/chromium python verify.py. The test exercises standalone and loopback modes. It deliberately triggers an HTTP 409 for outside edits. It never modifies Windows settings.

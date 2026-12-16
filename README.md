# Navo Studio

**New way of organizing knowledge**

Navo Studio is an offline document editor for Windows and the browser. Write on a formatted page, switch to the underlying text, or read without the editing toolbar. Your documents stay on your computer.

**[Download for Windows](https://github.com/akash-decoder/navo-studio/releases/download/v0.6.0/Navo-Studio-Windows-0.6.zip)** · **[Download the browser editor](https://github.com/akash-decoder/navo-studio/releases/download/v0.6.0/Navo-Studio-0.6.html)** · **[Try a sample document](https://github.com/akash-decoder/navo-studio/releases/download/v0.6.0/Welcome.navo)**

## Two ways to try Navo

- **Try the editor:** [download Navo Studio and open `Welcome.navo`](https://github.com/akash-decoder/navo-studio/releases/tag/v0.6.0). This is a short editor tour.
- **See what the format adds:** open [`metrics.navo`](https://github.com/akash-decoder/navo-studio/blob/v0.6.0/metrics.navo). The tagged SDK retrieves the regression fixture with its pairing and missing-predictions rules. The default SDK retrieval of the Markdown export keeps the parent section but misses the explicitly linked sibling rule. That is a specific SDK comparison, not a general claim about all Markdown retrieval.

## What is a .navo file?

A `.navo` file is a UTF-8 text document. In its simplest form it reads like Markdown. A title starts with `#`, a section starts with `##`, and a pair of asterisks on each side makes text bold.

```markdown
# My study plan

## Monday
Review **Python functions** and write two examples.

## Tuesday
- Run the tests
- Fix one bug
```

You can type that example in a text editor and save it as `Study-plan.navo`. In Navo Studio, the headings become a clickable outline. In **Write** mode, you can use toolbar buttons without typing any formatting symbols.

Some Navo documents also store section IDs, prerequisites and source labels. Those files open in **Source** mode to protect their annotations. See [the format guide](docs/FORMAT.md) for examples.

![Navo Studio showing the document outline, visual formatting toolbar and Welcome page](docs/navo-studio.png)

## Open your first document

The file format needs no installation. Choose an editor based on how you want to work.

### Browser · no installation

1. Download [Navo-Studio-0.6.html](https://github.com/akash-decoder/navo-studio/releases/download/v0.6.0/Navo-Studio-0.6.html) and open the saved file in Chrome or Edge.
2. Choose **File → Open file** to open [Welcome.navo](https://github.com/akash-decoder/navo-studio/releases/download/v0.6.0/Welcome.navo), or **File → New document** to start writing.
3. Choose **File → Save as**. If the browser cannot save directly, use **File → Download a copy**.

### Windows 10 or 11 · x64

1. Download the [Windows ZIP](https://github.com/akash-decoder/navo-studio/releases/download/v0.6.0/Navo-Studio-Windows-0.6.zip) and select **Extract All**.
2. Run **Install Navo.cmd** and confirm the prompt. This registers the app for your Windows account.
3. Double-click **Welcome.navo**. If Windows asks which app to use, choose **Navo Studio** and select **Always**.
4. Use **File → Save as** to make your own copy, then press **Ctrl+S** to save edits.

The Windows build is unsigned. If you prefer to skip installation, use the HTML editor. [Setup, file limits and removal instructions](Start-Here.txt) · [Download checksums](SHA256SUMS.txt)

## Which format should I share?

| Choose | When you want to |
| --- | --- |
| **.navo** | Keep editing a document and preserve Navo annotations. |
| **.md** | Publish the visible text on GitHub or use a Markdown editor. |
| **.docx** | Give someone an editable copy in Word. |
| **PDF** | Share a finished page. Choose **Export → Print / Save PDF**, then **Save as PDF**. |

Word import reads text. Complex formatting and images may be lost. Save before closing because there is no autosave. Review exported copies because they include all section bodies.

## For developers

[Build and test](BUILD.md) · [JavaScript and TypeScript SDK](sdk/README.md) · [Release files](https://github.com/akash-decoder/navo-studio/releases) · [Report an issue](https://github.com/akash-decoder/navo-studio/issues)

## Verification

[![Windows native verification](https://github.com/akash-decoder/navo-studio/actions/workflows/windows-native.yml/badge.svg)](https://github.com/akash-decoder/navo-studio/actions/workflows/windows-native.yml)

The browser editor and local document service were previously tested on Linux with Chromium. The v0.6.0 release binary was cross-compiled. The native Windows workflow now builds the editor and executable on Windows, runs Go desktop tests and uploads a build artifact. Check the workflow results for the actual status.

**Interactive installer acceptance checks (still required):** On a clean Windows 10/11 test account or VM, extract the release ZIP and:

1. Run Install Navo.cmd, confirm the prompt, and check that Navo.exe is installed under %LOCALAPPDATA%\\NavoStudio.
2. Double-click a copy of Welcome.navo; choose Navo Studio if prompted. Verify the document loads and can be edited and saved with Ctrl+S. Reopen it to check persistence.
3. Confirm that an existing default application is not replaced without consent. Test cancellation as well.
4. Close Navo, run Uninstall Navo.cmd from the extracted folder and confirm that the installed executable and Navo-specific registration are removed while the documents and unrelated app registration remain intact.
5. Record the Windows version, release or commit, and pass/fail for each check. Do not mark the release as installer-verified until these checks pass.

The automated workflow does not certify interactive installation, Windows 10 compatibility, SmartScreen behavior, or file associations.

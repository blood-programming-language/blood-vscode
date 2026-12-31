# Blood Programming Language for VS Code (Unofficial)

**Syntax highlighting, language-server startup and project commands for Blood.**

An independent community extension maintained by [@CodesbyFebin](https://github.com/CodesbyFebin) as part of the [Blood Programming Language organization](https://github.com/blood-programming-language). It incorporates upstream grammar and language configuration under the included MIT license.

## Install locally

1. Install VS Code 1.91 or later and a compatible [Blood compiler](https://github.com/anomalyco/blood).
2. In Extensions, choose **Install from VSIX…** and select the supplied v0.1.1 package.
3. Open a trusted Blood project containing `package.blood`. Open a `.blood` file.
4. Use the Command Palette: **Blood: Check**, **Blood: Test**, or **Blood: Run**.

Alternatively: `code --install-extension blood-vscode-0.1.1.vsix`

## Settings

| Setting | Default | Purpose |
| --- | --- | --- |
| `blood.path` | `blood` | Compiler executable or absolute path (machine scope). |
| `blood.lsp.enabled` | `true` | Start `blood lsp` in trusted workspaces (machine scope). |

Commands choose the active editor's workspace, prompt if ambiguous, and search from the editor's directory toward the selected folder for the nearest `package.blood`. They run fixed argument vectors, without shell interpolation. The language client starts only in trusted open workspaces and restarts when the executable changes.

## FAQ

| Question | Answer |
| --- | --- |
| How do I enable Blood highlighting? | Open a `.blood` file with the extension installed. |
| Do I need to install the compiler separately? | Yes; the extension never downloads or installs Blood. |
| Can I run a check in a nested package? | Yes, commands choose the nearest manifest inside the selected folder. |
| Does the extension run in untrusted workspaces? | It declares no untrusted-workspace support; running tools requires trust. |
| Is it in the marketplace? | Not published or verified; the supplied package is for local testing. |

## Develop and verify

```bash
npm ci
npm test
vsce package
```

The six tests use a mocked VS Code API; a real extension-host installation, LSP connection and compiler command have not been tested. The provided VSIX was repacked from the supplied VSIX, preserving its production dependency files. Rebuild with a reviewed version of VSCE before marketplace submission. Verify the publisher ID and repository before publishing. Current tested runtime: Node.js 24.

See [SECURITY.md](SECURITY.md), [llms.txt](llms.txt), and [upstream Blood](https://github.com/anomalyco/blood). MIT licensed.

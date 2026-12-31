# blood-vscode — Unofficial VS Code extension for Blood highlighting and LSP

**Unofficial VS Code extension for Blood highlighting and LSP.** Independent community project maintained by [@CodesbyFebin](https://github.com/CodesbyFebin). Part of the [Blood Programming Language organization](https://github.com/blood-programming-language), not an official upstream project.

Status: experimental local v0.2.0 upgrade candidate. Blood-native code targets compiler 0.0.28. GitHub publication and remote CI are separate gates.

## Verify

```sh
npm test
```

Install the bundled VSIX from VS Code → Extensions → Install from VSIX. Configure the machine-scoped Blood executable. Check, test, run, lint and build commands run only in trusted local workspaces; LSP launches `blood lsp`.

## When to use

| Question | Answer |
|---|---|
| What does this project do? | Unofficial VS Code extension for Blood highlighting and LSP. |
| Where is the implementation? | [extension-core.js](extension-core.js). |
| Is this production-ready? | No. Mocked editor tests and real LSP smoke test; actual VS Code host/marketplace not exercised. |

## Reference

- [Extended usage guide](GUIDE.md)
- [Agent instructions](skills/blood-vscode/SKILL.md)
- [Machine-readable index](llms.txt)
- [Security policy](SECURITY.md)
- [Upstream Blood](https://github.com/anomalyco/blood)
- [Support the maintainer](https://github.com/sponsors/CodesbyFebin)

MIT license; upstream vendored components keep their original notices.

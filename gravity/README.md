<!-- modjolt:generated start -->

# excalidraw/excalidraw: I want Excalidraw drawings to obey gravity: shapes fall and stack, arrows…

**Author not named**

A community mod. Not reviewed by ModJolt. Not endorsed by excalidraw.

I want Excalidraw drawings to obey gravity: shapes fall and stack, arrows hang like ropes, locked shapes hold still, and undo puts everything back

![An Excalidraw architecture diagram with gravity on: erasing one arrow drops payments, which pulls the services tied to it; then a tower of boxes topples when its small red block is erased, and undo pu](evidence/gravity.gif)

_An Excalidraw architecture diagram with gravity on: erasing one arrow drops payments, which pulls the services tied to it; then a tower of boxes topples when its small red block is erased, and undo pu (mod content `9e33738667d9`, 2026-12-16)._

## Use

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** There is no link to paste. The request appears when the mod is published. Until then this copy is the mod.

To run it yourself: approve it in your own terminal, then `modjolt use`.

Nothing from the mod runs until you approve it in your own terminal. ModJolt is tested with Node.js 20, 22 and 24.

## Share

Nothing is sent until you approve a publish plan in your own terminal. The repository would be under your GitHub account. The description would not call it an official ModJolt mod.

## Where it runs, and what was checked

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. The checks ran the app on the host. | Code: commit `a2ec2889babf` (from tag `v0.18.1`), mod content `9e33738667d9`. Environment: macOS 27.3 (Apple silicon), on the host. Checks: shapes-fall passed, drawing-unchanged passed. Date: 2026-12-16. ModJolt 0.4.0-rc.6. |
| Linux | Not recorded. | Not recorded. |

ModJolt has not reviewed this mod. The author's own verification is not assumed: ModJolt runs every check again on your machine when you import it. The checks ran with Node 22.22.1.

## What it does and does not do

It changes these files of excalidraw/excalidraw at commit `a2ec2889babf` (from tag `v0.18.1`):

- `packages/excalidraw/actions/actionHistory.tsx`
- `packages/excalidraw/actions/actionToggleGravity.tsx`
- `packages/excalidraw/actions/index.ts`
- `packages/excalidraw/actions/shortcuts.ts`
- `packages/excalidraw/actions/types.ts`
- `packages/excalidraw/appState.ts`
- `packages/excalidraw/components/App.tsx`
- `packages/excalidraw/components/CommandPalette/CommandPalette.tsx`
- `packages/excalidraw/components/icons.tsx`
- `packages/excalidraw/gravity/index.ts`
- `packages/excalidraw/gravity/physics.ts`
- `packages/excalidraw/keys.ts`
- `packages/excalidraw/locales/en.json`
- `packages/excalidraw/types.ts`

| Check | What it shows | Command |
|---|---|---|
| `shapes-fall` | proof: failed without the mod, passed with it | `node "$APEX_CHECKS/gravity.mjs" falls` |
| `drawing-unchanged` | guard: passed with and without the mod | `node "$APEX_CHECKS/gravity.mjs" still` |

The app's own tests: run by the author with this mod (`modjolt test`): cannot compare: the test command fails on the untouched version without any recognisable test failure.

It does not touch your existing copies of excalidraw or their data: your agent fetches a fresh copy. Undo restores code, not data the app stored while the mod ran. A check proves the behaviour it tests, not that the code is safe.

**Safety.** Someone else's code. Its checks, dependency install and build then run in the operating system's sandbox and with no network (the dependency download alone reaches package registries, and runs no scripts; the dependencies' install scripts, the app's own lifecycle scripts such as `prepare`, and builds then run sandboxed without network). The app then runs with your own rights.

## Licence

- Upstream: [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw), MIT; its licence file: [UPSTREAM-LICENSE](UPSTREAM-LICENSE) (`LICENSE`). The change follows the upstream licence.
- This repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)), unless their creator says otherwise.
- Independent of the excalidraw/excalidraw project. Licence notices stay if the credit below is removed.

<!-- modjolt:generated end -->

Made with [ModJolt](https://github.com/modjolt/modjolt). This line may be removed. The licence notice stays.

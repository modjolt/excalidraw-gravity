# Excalidraw, with gravity

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by the Excalidraw project.

![An Excalidraw architecture diagram with gravity on: erasing one arrow drops payments, which drags down the services tied to it; then a tower of boxes topples when its small red block is erased, and undo puts it back](images/gravity.gif)

Turn on gravity in [Excalidraw](https://github.com/excalidraw/excalidraw) **v0.18.1** and the diagram behaves like real things: shapes fall and stack, arrows hang like ropes, and erasing one dependency brings down whatever was hanging from it. Undo puts it back. Nobody asked for this one.

### [Try it in your browser](https://modjolt.github.io/excalidraw-gravity/)

Press **Turn on gravity**, then erase the arrow above payments.

Not smooth in your browser? [Tell us](https://github.com/modjolt/modjolt/issues/14), it takes two minutes.

To keep a copy, [download excalidraw-gravity.html](https://github.com/modjolt/modjolt/releases/download/gravity-demo-2/excalidraw-gravity.html) (8 MB) and open it. It works offline. You can open your own diagram in it and record the fall as a video; nothing is uploaded.

**Discussed in** [excalidraw #13065](https://github.com/excalidraw/excalidraw/discussions/13065).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me excalidraw/excalidraw with this exact mod: https://github.com/modjolt/excalidraw-gravity/tree/05d0b8a8da6f21a7741f84b7de115ea212e0641e/gravity and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the Excalidraw version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `05d0b8a8da6f21a7741f84b7de115ea212e0641e`.

## What it does and does not do

Right-click the canvas and choose **Gravity**, or press Alt+G (Option+G on a Mac).

- Shapes fall to the bottom of the window, tip over and stack. Text and groups move as one piece.
- An arrow tied to two shapes is a rope. Erase it to cut it.
- A locked shape never moves, so it works as a shelf or a hook. A locked line or pencil stroke is a ramp or a bowl.
- Drag a shape and let go to throw it.
- The result is an ordinary drawing: you can save it, export it and undo it. Undo also switches gravity off.

It is off until you turn it on, and it is not available during live collaboration or in view mode. Shapes are treated as convex, so an unlocked bowl is solid. Elbow arrows hold like ropes but keep their right angles. Frames, and what is inside them, stay put.

**How it works.** The physics is [one file of 502 lines](https://github.com/modjolt/excalidraw-gravity/blob/05d0b8a8da6f21a7741f84b7de115ea212e0641e/gravity/patch.diff) with no dependencies: convex polygons, separating-axis collision with contact clipping, and a sequential-impulse solver with warm starting at 120 steps a second. A rope is a distance limit that only pulls. Shapes that already overlap when gravity is switched on pass through each other until they part, so a nested diagram doesn't explode. It uses no randomness.

**Tried in** Chrome on a Mac, and in WebKit, Safari's engine, at desktop and phone size.

Excalidraw's own tests: 919 of 920 pass. The one that fails compares the exact list of items in the canvas menu, which now has one more.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-16, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-16. Code: Excalidraw v0.18.1, mod tree `05d0b8a8da6f21a7741f84b7de115ea212e0641e`. Evidence: `gravity/images/gravity.gif` in that tree. Checks: `shapes-fall` and `drawing-unchanged`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 22. Yarn via Corepack. Builds the app before its checks.

## Licence

Independent mod, not endorsed by the Excalidraw project; the code change follows Excalidraw's MIT licence ([UPSTREAM-LICENSE](gravity/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->

# Mini World

Pick a friend and tap anywhere on the little planet. Follow a woodland path, climb the stairs in the lookout, or walk straight into the sea. Sunny will put on a swim ring.

**[Download the game](docs/mini-world.zip?raw=true)** · [Watch a 25-second tour](docs/mini-world-tour.mp4?raw=true)

[![Sunny and friends on a woodland path above Blueberry Bay](docs/images/mini-world.png)](docs/mini-world-tour.mp4?raw=true)

## Start playing

Unzip the download and open **Mini World.html** in Edge, Chrome or another browser that supports 3D graphics. You can play offline. There’s no account, timer or score to beat.

Try tapping the **gold star** just above Sunny. Watch Sunny walk around the trees to pick it up. There are twelve shapes to find across the forest, desert, ocean and snow. Choose **Find a shape** for a hand, or explore at your own pace.

| To… | Try this |
| --- | --- |
| Walk or swim | Tap a destination, use the arrow keys or press W, A, S and D. |
| Look around | Drag to turn the world. Scroll or pinch to zoom. The crosshair brings you back. |
| Switch friends | Tap a portrait or an animal. Animals stay on their home island. |
| Travel | Choose a person, then pick a place at the bottom of the screen. |
| Hop or splash | Press Space or tap the button on the right. |
| See the village at dusk | Tap the moon. Tap the sun to bring back daylight. |

**Try the tall house.** Tap the green roof in the woods. The camera moves in as you enter. Go upstairs, sit at the table or take a nap. You can switch to another friend while the first one sleeps.

The game remembers your shapes in the same browser on this device. Your friends return to their starting places when you reopen the game. To start the hunt again, open **?** and choose **Reset shapes**.

<details>
<summary>Run or change the game from source</summary>

With Node.js 22.13 or later installed, run these commands from the project folder.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To create a standalone copy, run `npm run portable` and open `outputs/Mini World.html`.

On Windows with Edge installed, run `.\scripts\install-windows.ps1` in PowerShell after building the standalone copy. This adds a desktop shortcut. Run the same two steps to update it.

To refresh the download on Windows, run `Compress-Archive -Path 'outputs/Mini World.html','LICENSE' -DestinationPath docs/mini-world.zip -Force`.

For the web build, run `npm run build` followed by `npm start`. Run `npm run typecheck`, `npm run lint` and `npm run test:server` to check the build. Run `npx playwright install chromium` once, then `npm test` to check gameplay.

</details>

[MIT License](LICENSE)

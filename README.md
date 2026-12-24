# FX Pulse

FX Pulse is a standalone FiveM resource for client performance monitoring, entity inspection, and server resource management. It runs on FXServer with ESX, QBCore, Qbox, or without a gameplay framework.

![FX Pulse overview with frame rate, frame time history and entity pools](docs/overview.jpg)

*Browser preview with sample data.*

## Install on FiveM

1. Place the resource folder in your server's `resources` directory as `fx-pulse`. The shipped NUI lives in `web/build`.
2. Add the ACE grant and resource to `server.cfg`. Replace the placeholder with the license identifier for a trusted operator.

   ```cfg
   add_ace group.fxpulse command.fxpulse allow
   add_principal identifier.license:YOUR_LICENSE_IDENTIFIER group.fxpulse
   ensure fx-pulse
   ```

3. Join the server and press **F7** or run `/fxpulse`. Change the default command or key in `config.lua`. Players can also rebind the key in FiveM settings. The ACE name stays `command.fxpulse`.

Grant the ACE only to server operators who should be able to manage resources and remove entities. Add entries such as `['resource-name'] = true` to `protectedResources` in `config.lua` for services that should stay running. FX Pulse protects itself automatically. Enable OneSync for server-side deletion of networked entities.

## In-game controls

| View | What it shows or does |
| --- | --- |
| Overview | Current FPS, frame time, a 60-sample chart, streamed pool counts, player zone and coordinates, pending streaming requests, and the profiler's Lua heap. |
| Entity radar | Vehicles, peds, and objects in the client’s streaming scope. Filter by radius, type, model, script, hash, or network ID. Sort by distance or owner script. |
| World inspector | Use the crosshair action to draw a line and marker on the entity. The panel collapses while the marker is active. Press **Esc** to return to the radar. |
| Resources | Refresh the server inventory, filter by state, or confirm a start, stop, or restart. Refresh again to see changes made outside FX Pulse. |
| Copy report | Copy a Markdown snapshot with the last 60 samples, script counts, and the ten nearest entities in the configured report radius. A manual copy field opens if clipboard access fails. |

**Keep game input** forwards movement and driving controls while the panel has focus. Mouse look, firing controls, and the pause menu stay suppressed while the switch is on. Press **Esc** from the main panel or use the close button to release focus.

## Sampling and entity actions

The overview reads client pool counts every 500 ms by default. The radar reads entity details at the same interval while its tab is active. The inspector suspends detailed scans while drawing. Closing FX Pulse stops telemetry, pool scans, and per-frame drawing. Use the FiveM resource monitor to check timing on your client.

Entity counts describe the local streaming scope. Owner script information is limited to what the client native reports, so some rows appear as `Unknown`. The Lua heap is the profiler runtime's memory usage. Pending streaming requests are a point-in-time count and may change between samples.

Teleport moves your ped beside the selected entity and requires you to exit any vehicle first. Deleting a networked entity uses the server's OneSync entity handle after checking ACE, range, routing bucket, model, type, and player occupancy. For local entities, FiveM validates ACE on the server before the client rechecks and deletes the local handle. Player peds and vehicles carrying players are protected. The default deletion radius is 100 m.

## Develop the NUI

```sh
cd web
npm ci
npm run dev
```

Open the URL Vite prints. The browser preview uses fixture telemetry and simulates entity and resource actions in memory. A page refresh resets its data.

Run `npm run build` to type-check the frontend and regenerate `web/build`. Restart the resource to load the new files. The deployed resource serves fonts, icons, and scripts locally.

Built for FiveM's [full-screen NUI](https://docs.fivem.net/docs/scripting-manual/nui-development/full-screen-nui/) and [OneSync](https://docs.fivem.net/docs/scripting-reference/onesync/). The resource uses the [MIT license](LICENSE). Bundled dependencies have their own [license notices](web/public/THIRD-PARTY-NOTICES.txt).

## Need help with your server?

FX Pulse is made by [Just Services](https://www.justservices.eu/en/fivem/?utm_source=github). Check a script for common bugs and lag in our [free Lua scanner](https://www.justservices.eu/en/scanner/?utm_source=github), or ask on [Discord](https://discord.gg/JW6aVd8Tqy).

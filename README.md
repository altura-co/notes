# notes.altura

Open `/new`, type, and it's saved. `/home` lists what you wrote.

A sheet gets its id only after you've typed and the first autosave has landed. Until then nothing is written.

```sh
npm install
npm run dev      # web on :5173, fate server on :8790
npm test         # Playwright, against a throwaway database
npm run build    # build and type-check; also publish on the linked checkout
npm start        # serve the bundle locally
```

Local runs use `data/dev.db` (SQLite). Set `NOTES_DB` to override it, `PORT` and `HOST` to change where the local server listens.

## Persistent local service

A systemd user socket listens on `127.0.0.1:4401` across restarts. Open http://127.0.0.1:4401/new on the same machine. The app has no authentication. Anyone who can reach it can read or delete notes.

`npm run build` publishes from the current checkout. On a systemd host it relinks `~/.config/systemd/user/notes-altura.{service,socket}` to this checkout when they point elsewhere, reloads systemd, and enables the socket. It builds and type-checks before switching `~/.local/share/notes-altura/current` to a snapshot of the app and dependencies. It restarts the service, checks `/new` and a fate read, then removes the previous release. Startup failure switches back to the previous code, not the database. Keep migrations backwards compatible and back up `~/.local/share/notes-altura/notes.db` before schema changes.

Only deployments on the systemd host need `flock` from [util-linux](https://github.com/util-linux/util-linux) to prevent overlapping deployments. Local builds on macOS don't need it. Use `npm run bundle` to build without publishing even on the service host.

One-time setup requires Node 24 at `~/.local/bin/node`, a free loopback port 4401, `jq` and `curl`. Enable user lingering if the service should run while you're logged out.

```sh
npm run build
```

Check with `systemctl --user status notes-altura.{socket,service}` or `journalctl --user -u notes-altura.service`. Moving the checkout needs no manual relink; the next build updates the units.

Data goes through [fate](https://fate.technology) over its native HTTP protocol: `server/views.ts` declares what a note exposes, `server/fate.ts` holds the three mutations, and `src/views.ts` is what each screen selects.

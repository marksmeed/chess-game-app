# Friends server

Keeps games between two friends in step for Quirky Chess. One Node program (22.13 or newer; the set-up installs 24) and one SQLite file, so it runs on any small Linux server.

- `src/room.js` is the game between two friends: invites, moves, giving up, another game. Every move is checked with the game's own rules.
- `src/rules.mjs` is made from the game's `rules.js`. After the rules change, run `./build-rules.sh path/to/rules.js`, then `npm test`. Update the server before or together with the apps.
- `src/server.js` is the program: web requests, live connections, storage.
- `npm install && npm test` plays every kind of game to the end and tries to cheat. It needs nothing else running.

## Put it on a server

On a fresh Ubuntu 24.04 server, with a web address such as `play.example.com` pointing at it, copy this folder over and run as root:

    deploy/setup.sh play.example.com

It installs Node and Caddy (which looks after the HTTPS certificate), a firewall, automatic security updates and a nightly copy of the games. Run it again to update. The nightly copies stay on the same server, in `/var/backups/chess`, seven days' worth; they do not help if the whole server is lost.

To put a copy back: stop with `systemctl stop chess`, delete `rooms.db-wal` and `rooms.db-shm`, unzip the copy over `/var/lib/chess/rooms.db`, make `chess` its owner, then `systemctl start chess`.

`https://<address>/health` says whether it is well. The game finds the server through `window.quirkyServer`, set before `game.js` loads. Until then nothing about online play is shown.

## What it knows

A random six-letter code for each pair of friends, a scrambled key for each phone, the pieces on the board and the moves. No names, accounts, contacts or chat. Network addresses are held in memory for up to a minute, to stop people guessing codes, and are never written down. Invites nobody uses go after 3 days, games nobody touches after 60, and either friend can delete a game at once.

Known limits: both phones hold the whole board, so someone who takes the app apart could see through the fog. A new phone cannot take over an old phone's games. Notifications ("it's your move") are not built; `nudge` in `src/server.js` is where they go.

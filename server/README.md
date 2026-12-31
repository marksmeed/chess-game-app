# Friends server

Keeps each player's friends list, and the games between friends, in step for Quirky Chess. One Node program (22.13 or newer; the set-up installs 24) and one SQLite file, so it runs on any small Linux server.

- `src/room.js` is the game between two friends: moves, giving up, another game. Every move is checked with the game's own rules.
- `src/rules.mjs` is made from the game's `rules.js`. After the rules change, run `./build-rules.sh path/to/rules.js`, then `npm test`. Update the server before or together with the apps.
- `src/server.js` is the program: friends, live connections, storage.
- `npm install && npm test` plays every kind of game to the end and tries to cheat. It needs nothing else running.

## Put it on a server

On a fresh Ubuntu 24.04 server, with a web address such as `play.example.com` pointing at it, copy this folder over and run as root:

    deploy/setup.sh play.example.com

It installs Node and Caddy (which looks after the HTTPS certificate), a firewall, automatic security updates and a nightly copy of the games. Run it again to update. The nightly copies stay on the same server, in `/var/backups/chess`, seven days' worth; they do not help if the whole server is lost.

To put a copy back: stop with `systemctl stop chess`, delete `friends.db-wal` and `friends.db-shm`, unzip the copy over `/var/lib/chess/friends.db`, make `chess` its owner, then `systemctl start chess`.

`https://<address>/health` says whether it is well. The game finds the server through `window.quirkyServer`, set before `game.js` loads. Until then nothing about online play is shown.

## How friends work

Each phone gets a player: a made-up name and picture chosen from a fixed list, and a friend code. Typing someone's code asks to be their friend; they have to accept before either can start a game. There is no search. Either side can remove or block the other. Blocking also changes the blocker's code, and the other player is not told. Nicknames stay on the phone that typed them.

A player can ask for a rescue code to write down. Typed into a new phone, it moves the friends and games there and shuts the old phone out. It works once. Without it, a lost phone means starting again.

## What it knows

For each player: the number of their made-up name and picture, their friend code, the day they last played, who their friends and blocked players are, and scrambled copies of their phone's key and rescue code. For each game: the pieces and the moves. No real names, accounts, contacts or chat. Network addresses are held in memory for up to a minute, to stop people guessing codes, and are never written down.

Friend requests nobody answers go after 30 days, games nobody touches after 60, and players who have not been back for a year are deleted. "Delete me" in the game removes a player at once. The nightly copies keep deleted things for up to a week more.

Known limits: both phones hold the whole board, so someone who takes the app apart could see through the fog. Notifications ("it's your move") are not built; `nudge` in `src/server.js` is where they go.

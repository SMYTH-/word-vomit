# Word Vomit — version 3

A mobile-first multiplayer comedy game built with React, Vite, TypeScript and Node 24 + SQLite. Hosted on Railway with a persistent /data volume. This version replaces the earlier board-game-inspired rule set with a distinct original points-based game.

## Play

- 3–12 players join using a five-character room code or link.
- Choose party (everyone writes) or head-to-head (two writers, the other players vote). Writers rotate towards the least-played players.
- Choose 5, 7 or 10 rounds and a 45, 60 or 90 second writing timer.
- Each round deals 75 new word tiles (25 connecting words, 38 general words, 12 cheeky words). Use up to ten to write a reply. Drafts are saved and timeouts submit the latest saved draft.
- Round twists are shuffled: Straight Face, Sabotage (choose a word a rival must use, automatically appended if they omit it), Secret Word (+2 points for using the private mystery word).
- Anonymous group voting awards one point per vote, +2 for round winners, +2 for successful secret words. Highest cumulative points wins.
- Add up to 40 custom prompts to mix into a 200-prompt original deck, including 50 double-meaning prompts.
- Big-screen mode shows the room code, prompts, timer, answers and scoreboard without revealing private hands, private secret words or voting identities.
- Existing rooms from v2 require a new room. The SQLite database format is unchanged.

## Development

```sh
npm ci
npm test
npm run build
npm start
```

Server binds to PORT (default 3000). DATA_DIR defaults to ./data locally. On Railway it uses RAILWAY_VOLUME_MOUNT_PATH. Keep one replica with a persistent volume. Old rooms expire after 24 hours.

The Word Vomit name is provisional for commercial use and has not been trademark-cleared. The prompt deck was independently authored for this release; comprehensive third-party content/IP clearance has not been performed.

# Biblioteka Hydry (Piotr's library page)

A private claude.ai Artifact page, not part of the game: lore, codex texts, mechanics and every game picture with a fixed number. Piotr reads it, edits texts, writes ideas and notes on pictures; every save goes to a log he can copy and paste to Claude or Astra.

- Page: https://claude.ai/artifact/7zPT15ECCphPQQ8Ne8D6Py (slug 389a0fa4-90b7-4d4e-8311-dbaa5b561e18; private, in the Hydra project).
- Build: `python3 tools/library/build.py library-dist` (needs Pillow). Reads GAME_DESIGN.md, src/data/*.json, src/assets/manifest.json; writes data.json and img/<number>.webp; copies index.html, app.js, style.css. Then republish library-dist to the artifact with publish_files (patch mode keeps old files; at most 256 files a call, so send img/ in two calls). The page declares the db capability; keep it declared.
- File limit: one artifact version holds at most 512 files. Pictures 1..480 are files img/<n>.webp; later numbers are inlined in data.json as data URIs (build.py FILE_PICTURES). When republishing, remove img/<n>.webp above 480 if the artifact still has them.
- Picture numbers: `art-numbers.json` (number -> manifest key). A key keeps its number forever, new keys get the next number. Commit it after every build. Astra/Claude: "#57" in Piotr's notes = key art-numbers.json["57"].
- Pictures are always shown whole (Piotr, 2026-12-29: "dopasuj lepiej grafiki bo przegladarka ucina"): `contain`, never `cover`, with the number under the picture, not on it. Header pictures (`UI` in build.py) are wide ones, about 3:1, so they fill the strip.
- Piotr's own data lives only in the artifact's database, never in this repo, so rebuilding never touches it: collections `edits` (his text of an entry: entry id, text, base = repo text when he edited), `ideas`, `artnotes` (by picture number), `log` (one doc per save: at, kind edit|restore|idea|ideaDel|art, target, title, text, prev), `meta/handoff` (when he last marked the log as passed on). A Claude session reads them with the artifact db tools (db_list on the slug).
- Entry ids are stable (`codex:<id>`, `event:<id>`, `doc:<section number>` ...); renaming an id in the data orphans his edit of it, so keep ids.
- His edits are notes until someone puts them into the game.

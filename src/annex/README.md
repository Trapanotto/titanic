# Writing a station (rooms/*.ts)

A station is a room behind a door of the passages. It is built when somebody opens that door, is alone in view, and is thrown away later. One file per station, lazily loaded: `export default station('gym', { size, mood, people, *build(b, ctx) { … } })`.

Read first: `src/core/kit.ts` (the builder: everything is written through it), `room.ts` (station, shell, exit), `props.ts` (plain furniture), `src/world/furniture.ts` (fine furniture: bergere, sideChair, roundTable, tableLamp, bouquet, palm, sconce, diningChair, cloth, cover, panel, archWall, loft, contact, finish), `mats.ts` (wall and floor surfaces), `interior.ts` for usage. Good examples of finished rooms: `src/world/lounge.ts`, `src/world/dining.ts`.

**Coordinates.** Room coordinates: +x towards the bow, +y up (0 = floor), +z to starboard. `station()` puts the origin into the ship. Yaw 0 looks to the bow, +90° (in radians) to starboard. All helpers take room coordinates.

**Rules**
- Lamp light is baked per vertex: `b.lamp(x,y,z,intensity,color,radius)`. Without lamps a room is black. Large faces are subdivided by `cut` so that pools of light show; typical: ceiling fittings 1.3–2, table lamps 0.6, warm colours 0xffd49c. Never use three.js lights.
- Draw calls: everything static goes into the builder; one mesh per material. At most ~10 materials of your own, registered with `material('gym/…', …)` at module level. GLSL recipes get `p` in 0..1, tileable, helpers `vn(p,period)`, `fbm(p,period)`.
- Triangles per station: tier 0 ≤ 35k, tier 1 ≤ 70k, tier 2 ≤ 160k, tier 3 ≤ 350k. Use `b.q.tier`, `b.seg()`, and `proto`/`stamp` for repeated things. Build time at tier 2 under 250 ms on an M4; `yield` every few ms.
- Movable things: `b.part(name,x,y,z,fn)` and move them in `update` through `b.parts[name]`. At most ~6 parts visible.
- Collision for everything one should not walk through (`b.solid`, `b.wall`), floors with `b.floor`. Leave passages of at least 0.9 m.
- Named places: `b.spot('<id>', …)` just inside the entrance looking into the room, and one `b.spot('<id>/<Name>', x,y,z,yaw,pitch)` for EVERY name listed for the station in the task: an accessible standing point about 1–1.5 m in front of the thing, looking at it (pitch in radians).
- `exit(b, ctx, id, x, z)` at every door that leads out.
- People: `people: [{ kind, x, y:0, z, yaw, pose, seat?, path?, seed }]` in room coordinates, kinds captain officer sailor steward operator stoker gentleman lady girl musician, poses stand walk sit work; most important first. Chairs for `sit` must fit (see dining.ts/lounge.ts).
- Small interactions are welcome when they fit (turn a wheel, ring a bell): `b.interact({...})`, `ctx.sound.play(cue, {x,y,z,volume})`, `ctx.ui.say('', text)`. Texts in German, short, historically careful.
- Historical appearance matters: the descriptions in `src/data/catalog.ts` and V1's sources say what was there. British/Irish 1912, warm electric light.
- Only touch your own files in rooms/. If a helper in room.ts/props.ts/furniture.ts is broken, report it instead of changing it.

**Checking.** A dev server runs at port 5188 (do not start or stop one).
`BROWSER=msedge node tools/shot.mjs --q 2 --out <dir> --go 'name=gym' --go 'bike=gym/Fahrrad' --go 'free=gym@x,y,z,yawDeg,pitchDeg'` writes PNGs and prints build ms, draw calls, triangles. Look at every picture with the Read tool. Check tier 0 and tier 3 once at the end. `npx tsc --noEmit` must be clean for your files.

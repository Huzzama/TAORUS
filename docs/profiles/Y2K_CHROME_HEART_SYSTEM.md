# Y2K Chrome: heart system

Status, 2026-12-31 (local time): **approved, and built as a prototype in 0.19.0.0.** Local only. What was built and how it differs from this text: [CHANGES_0.19.0.0](../CHANGES_0.19.0.0.md).

> **What "liquid heart" means.** It is the project's name for the whole family of 3D objects that look like liquid chrome or glass. An object can be a fish, a splash, a spiral, a star, a ribbon or an actual heart. Clarified on 2026-12-31 (local time). Where this document says "heart", it means such an object.

## 1. What makes them a family

- Same rough size, same seat in the room, same quality of light.
- Each has a silhouette of its own that is recognised within a moment. It does not have to be a heart shape.
- Each looks liquid: soft joins, no hard seams.
- They differ in outline, weight, holes, ends, surface and movement. Colour alone is not a difference.

A small four-pointed star may be the companion for small things, so that the main object is never repeated as an icon. "Like" keeps its clear, flat symbol, because there a heart is a control and not a sculpture.

## 2. Objects and their job

| Object | Page | Job in the music |
|---|---|---|
| Web with pointed ends | [Home](y2k-studies/home.jpg) | Holds the records |
| Spine | [Album](y2k-studies/album.jpg) | One thorn for each song, as long as the song |
| Wings of blades | [Artist](y2k-studies/artist.jpg) | Frame the person and lead to the records |
| Claws and tubes | [Player](y2k-studies/player.jpg) | Hold the record, lead to what comes next |
| The creature with three rings | Every page | Is the player |
| Ribbon, burst, wave, splash | Library, search, lyrics, settings | To be drawn |

## 3. How a heart is made

1. An object is described by a formula that gives the distance to its surface. Drips, points and holes are added with soft joins. This is what makes it look like one liquid.
2. A script turns the formula into a mesh, smooths it, and saves it when TAORUS is built.
3. TAORUS loads only the object of the page that opens.

The spine is special, because it depends on the record. It should be joined from a few ready vertebrae that are stretched, so that nothing heavy is computed while music plays. Not tried yet.

**Why not downloaded models:** licence and origin stay clear, every heart can be tuned with a few numbers, and all join in the same style. Splashes, spirals, ribbons and stars suit this method. A fish with fins is harder and may not. If a reference shows a form that a formula cannot reach, we can model it ourselves in Blender. That would be a tool on the desk and not part of TAORUS.

## 4. Assets

| Asset | Number | Estimate |
|---|---|---|
| Objects | 8 and the player | To be measured. The studies use 170,000 to 360,000 triangles for each page. That is too much for a live page and has to come down to the limit in the material system |
| Star | 1 | very small |
| Still pictures for the fallback | 8, in two sizes | to be measured |
| Rooms for reflection | 3, painted in code | no file |

## 5. Movement

- At rest: a slow turn of a few degrees and a slow swell of the surface.
- Near the pointer: leans slightly towards it.
- On an action: one clear answer, such as a drop that falls when a song joins the queue.
- **It does not pretend to hear the music.** TAORUS cannot read the sound of protected services. The heart may follow facts it does know: playing or paused, the place in the song, a change of song.

## 6. Between pages

The metal of one heart sinks into a flat pool, and the next rises from it. This works between any two shapes, needs no matching points, and can turn round halfway when somebody clicks quickly. Changing one mesh directly into the other was considered. It needs equal meshes and looks broken where one has holes.

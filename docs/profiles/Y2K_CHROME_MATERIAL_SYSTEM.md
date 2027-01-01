# Y2K Chrome: material system

Status, 2027-01-01: proposal. Chrome, pearl and glass were rendered in a [test outside TAORUS](y2k-studies/hearts.jpg), and chrome again in the [second sketches](y2k-studies/README.md). The test ran without a graphics card, so **it says nothing about speed**.

## 1. Why chrome needs a room

A mirror has no colour of its own. It shows what is around it. Chrome made from a grey gradient looks false because nothing moves in it when it turns.

TAORUS has no surroundings for reflections today. Its records use simple lighting (`MeshLambert`, `MeshBasic`) and our own shaders. What is missing is an **environment map**: a small picture of a room, prepared once, that all shiny materials read.

We paint this room in code: a gradient with a few bright panels, like a photographer's studio. three.js turns it into blurred versions for rough and smooth surfaces (`PMREMGenerator`). There is no photograph, no download and no licence.

Learned in the test: a room with a black background and small lamps made the heart nearly black with jagged highlights. A wide, soft gradient plus large panels fixed it. The second round went further: **bent strips of light** in the room make the metal look poured, and metal is darkened where other metal stands close to it. Both are prepared once, before drawing.

## 2. Materials

| Name | Made with | Main values from the test | Use |
|---|---|---|---|
| Polished chrome | `MeshPhysicalMaterial` | metal 1, roughness 0.045 | Companion forms, rings |
| Liquid chrome | The same, on a shape that flows | as above | Hearts, transitions |
| Pearl, iridescent | The same, with a thin film | metal 0.85, roughness 0.13, film 260 nm, film index 1.7 | Light pages, packaging |
| Holographic glass, 3D | Light passes through (`transmission`) | index 1.45, thickness 1.1, dispersion 6 | **One hero object at most** |
| Holographic glass, flat | CSS: thin tint, bright edge, slow change of colour | no blur of what is behind by default | Lists, menus, queue |
| Transparent glass | CSS or simple 3D without refraction | clear, edge light only | Cases, film over pictures |
| Dark cyber surface | CSS | near black, thin lines | Player bar, labels |

Flat glass has a purpose each time: it lies **over** something. A page does not put all content in glass cards.

## 3. Reusable configuration

```ts
// Proposal. Not in the code yet.
interface Finish { metal: number; rough: number; film?: number; clear?: number }
interface Room   { ground: string; middle: string; sky: string; panels: Panel[] }
```

- `finish` is a name from the table. `room` is one of `cool`, `pearl`, `mono`.
- The room may take its two panel colours from the cover, so that the same chrome belongs to each record.
- A palette option changes the room and the CSS variables together.

## 4. Light and reflection

- No live reflection of the interface. A page cannot be handed to WebGL as a picture, so a heart that "reflects the page" would be faked. Instead its room takes the colours of the page.
- A cover **can** be drawn into the room as a panel. Then the real cover is reflected. This is the basis of "artwork emerging from chrome".
- Rooms are prepared once per palette and kept: two at most.

## 5. Surface quality

The shape matters as much as the material. Small steps in a mesh become zig-zag highlights. In the test the mesh was smoothed, and the surface directions were smoothed more than the positions. The flow of light is then clean and the outline stays.

## 6. What can be reused

| Exists | Used for |
|---|---|
| three.js 0.188 | Everything. No second engine |
| `spectrum()` and `rainbow()` in `media/objects/shaders.ts` | Holographic foil on packaging. Shared as functions, not changed |
| `media/palette.ts` | Colours of room and accents |
| Springs in `media/objects/common.ts` | Movement of hearts |
| Resolution and frame rules of `media/theater.ts` | The background stage |

Vinyl finishes (`finishes.ts`, `pressing.ts`, the vinyl shader) are **not** part of this system.

## 7. Performance rules

Targets, not measurements. The prototype has to confirm or change them on the MSI.

| Rule | Value |
|---|---|
| Background frame rate | at most 30 pictures per second, 0 when hidden |
| Time on the graphics card for the background | under 4 ms at 1080p on the built-in Radeon |
| Resolution | up to 0.75 of the window, lowered when slow |
| Triangles on screen | under 60,000 |
| Glass with refraction | one object. Needs an extra drawing pass |
| CSS blur behind moving content | none |

Measured in the test: 12,000 to 18,000 points and 25,000 to 36,000 triangles for each heart, and 179 to 354 ms to compute one shape on a processor. That is too long to do in the interface while music plays, so shapes are prepared when TAORUS is **built** and only loaded at run time.

## 8. Fallbacks

1. 3D works: full materials.
2. Slow card: no refraction, glass becomes pearl, lower resolution.
3. No WebGL2, or the context is lost repeatedly: a still picture of the same heart, rendered by us and packaged.
4. Nothing loads: the page is complete without it, because no fact lives only in 3D.

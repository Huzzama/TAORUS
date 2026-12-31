// Which side of something is seen after a number of half turns. Apart from
// `common.ts`, so that the view can use it before three.js is loaded.
/** The back is seen after an odd number of half turns. */
export const reversed = (turns: number) => Math.abs(Math.round(turns)) % 2 === 1;
/** From 0 at either face to 1 edge on. */
export const swing = (turns: number) => Math.abs(Math.sin(turns * Math.PI));
/** From 0 at the front to 1 at the back. */
export const facing = (turns: number) => (1 - Math.cos(turns * Math.PI)) / 2;

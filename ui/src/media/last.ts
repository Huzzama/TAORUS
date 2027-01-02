// A picture of the record as it was last seen. When the large player gives way to the full screen, or back, the new
// view needs a moment to get ready. Until then it shows this picture in exactly the place where the record will be.
export interface Shot { picture: HTMLCanvasElement; /** Of what. */ key: string; /** Its size on the page, and pixels for one unit of the scene. */ w: number; h: number; px: number; /** How large the object is in the scene. */ frame: { w: number; h: number }; when: number }
export const last = { take: null as (() => Shot | null) | null, shot: null as Shot | null };
/** The newest picture of this object, or nothing when it was not on a moment ago. */
export function lately(key: string): Shot | null {
  const s = last.take?.() ?? last.shot;
  return s && s.key === key && performance.now() - s.when < 900 ? s : null;
}

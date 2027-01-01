// Services say the same thing twice: "Album, 2013" and then "2013". A page needs it once.

const words = (fact: string) => fact.split(/\s*[,\u2022\u00b7]\s*/u).map((w) => w.trim().toLowerCase()).filter(Boolean);
/** The facts without the empty ones and without those that another one already contains. */
export function once(facts: string[]): string[] {
  const all = facts.filter((f) => words(f).length);
  return all.filter((f, n) => !all.some((o, m) => {
    if (m === n) return false;
    const mine = words(f), other = words(o);
    return mine.every((w) => other.includes(w)) && (other.length > mine.length || m < n);
  }));
}

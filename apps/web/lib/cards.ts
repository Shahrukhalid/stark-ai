export const MAX_SLIDES = 10; // what Bluesky, Instagram and LinkedIn carousels have in common

/** Every slide the text makes: blank lines start a new slide; long paragraphs are split at sentence ends, then at words. */
export function allSlides(text: string, maxChars = 220): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)) {
    if (para.length <= maxChars) {
      out.push(para);
      continue;
    }
    // sentence ends in Latin, Urdu/Arabic, Hindi and Chinese/Japanese text
    const pieces = para.split(/(?<=[.!?؟۔।])\s+|(?<=[。！？])/).flatMap((s) => (s.length > maxChars ? byWords(s, maxChars) : [s]));
    let cur = "";
    for (const piece of pieces) {
      if (cur && `${cur} ${piece}`.length > maxChars) {
        out.push(cur);
        cur = piece;
      } else cur = cur ? `${cur} ${piece}` : piece;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

/** The slides of one carousel (at most ten). */
export function slides(text: string, maxChars = 220): string[] {
  return allSlides(text, maxChars).slice(0, MAX_SLIDES);
}

function byWords(text: string, max: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const word of text.split(/\s+/)) {
    if (cur && `${cur} ${word}`.length > max) {
      out.push(cur);
      cur = "";
    }
    let rest = word;
    while (rest.length > max) {
      out.push(rest.slice(0, max));
      rest = rest.slice(max);
    }
    cur = cur ? `${cur} ${rest}` : rest;
  }
  if (cur) out.push(cur);
  return out;
}

/** True when the text is written right to left (Urdu, Arabic, Hebrew…), judged by its first letter. */
export function isRtl(text: string): boolean {
  const first = text.match(/\p{L}/u)?.[0];
  return !!first && /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u.test(first);
}

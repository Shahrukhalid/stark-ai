const LINK = /https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]]/g; // same rule as URL_RE in services/api/stark/tools/social.py

/** Characters as the platform counts them (the policy check on the server uses the same rules). */
export function postLength(platform: string, text: string): number {
  if (platform === "bluesky") {
    // user-perceived characters: a flag or a family emoji is one
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].length;
    return [...text].length;
  }
  return [...(platform === "x" ? text.replace(LINK, "x".repeat(23)) : text)].length;
}

/** The campaign tag of an A/B test. Works for any script, so tests about different Urdu topics stay apart. */
export function abCampaign(topic: string): string {
  const slug = topic.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
  return `ab:${[...slug].slice(0, 40).join("") || "test"}`;
}

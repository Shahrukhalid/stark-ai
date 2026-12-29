import { describe, it } from "node:test";
import { bestSlots, nextSlots, toCsv } from "../lib/analytics";
import { allSlides, isRtl, slides } from "../lib/cards";
import { features } from "../lib/score";
import { abCampaign, postLength } from "../lib/textlen";
import { dropTime, localInput, timeAgo } from "../lib/time";
import type { PublishedPost } from "../lib/types";
import { expect } from "./expect";

describe("relative times", () => {
  const now = new Date(2026, 9, 26, 12, 0).getTime();
  const at = (min: number) => new Date(now + min * 60_000).toISOString();
  it("speaks about the past and the future", () => {
    expect(timeAgo(at(0), now)).toBe("just now");
    expect(timeAgo(at(-5), now)).toBe("5m ago");
    expect(timeAgo(at(-180), now)).toBe("3h ago");
    expect(timeAgo(at(5), now)).toBe("in 5m"); // a scheduled post used to say "just now"
    expect(timeAgo(at(180), now)).toBe("in 3h");
    expect(timeAgo(at(3000), now)).toBe(new Date(now + 3000 * 60_000).toLocaleDateString());
    expect(timeAgo(null, now)).toBe("");
    expect(timeAgo("not a date", now)).toBe("");
  });
  it("fills a date input in local time", () => {
    expect(localInput(new Date(2026, 0, 5, 7, 3))).toBe("2026-01-05T07:03");
  });
});

describe("dropping a post on a calendar day", () => {
  const now = new Date(2026, 9, 26, 12, 20);
  it("keeps the hour, moves today's past hour forward and refuses past days", () => {
    expect(dropTime(new Date(2026, 9, 28), 10, 30, now)).toEqual(new Date(2026, 9, 28, 10, 30));
    expect(dropTime(new Date(2026, 9, 26), 18, 0, now)).toEqual(new Date(2026, 9, 26, 18, 0));
    expect(dropTime(new Date(2026, 9, 26), 10, 0, now)).toEqual(new Date(2026, 9, 26, 13, 0));
    expect(dropTime(new Date(2026, 9, 26), 10, 0, new Date(2026, 9, 26, 12, 55))).toEqual(new Date(2026, 9, 26, 14, 0));
    expect(dropTime(new Date(2026, 9, 25), 18, 0, now)).toBeNull();
    expect(dropTime(new Date(2026, 9, 26), 10, 0, new Date(2026, 9, 26, 23, 10))).toBeNull();
  });
});

describe("auto-scheduling today", () => {
  it("uses the next good hour of the day when the best one has passed", () => {
    const now = new Date(2026, 9, 26, 12, 0); // Monday noon
    const slots = [{ weekday: 0, hour: 9, avg: 9, count: 2, label: "" }, { weekday: 0, hour: 18, avg: 5, count: 2, label: "" }];
    expect(nextSlots(slots, 1, new Set(), now)).toEqual([new Date(2026, 9, 26, 18, 0)]);
  });
});

describe("post traits in any language", () => {
  it("sees Urdu hashtags and questions", () => {
    expect(features("آپ کو کیا پسند ہے؟ #اردو #پاکستان")).toMatchObject({ hashtags: "few", question: true });
    expect(features("یہ نئی پوسٹ ہے۔")).toMatchObject({ hashtags: "none", question: false });
    expect(features("see https://x.example/?a=1")).toMatchObject({ question: false });
  });
  it("counts characters like the platforms do", () => {
    expect(postLength("bluesky", "👨‍👩‍👧‍👦🇵🇰")).toBe(2);
    expect(postLength("x", `Read https://example.com/${"a".repeat(80)}.`)).toBe(5 + 23 + 1);
    expect(postLength("mastodon", "héllo 🚀")).toBe(7);
  });
  it("gives every A/B topic its own campaign", () => {
    expect(abCampaign("Our new CSV export!")).toBe("ab:our-new-csv-export");
    expect(abCampaign("نئی ویڈیو") === abCampaign("پرانی پوسٹ")).toBe(false);
    expect(abCampaign("!!!")).toBe("ab:test");
  });
});

describe("carousel text", () => {
  it("splits Urdu sentences and text without punctuation", () => {
    const urdu = Array.from({ length: 12 }, (_, i) => `یہ جملہ نمبر ${i} ہے۔`).join(" ");
    expect(slides(urdu, 80).every((s) => s.length <= 80)).toBe(true);
    const plain = "word ".repeat(200).trim();
    expect(allSlides(plain, 100).every((s) => s.length <= 100)).toBe(true);
    expect(allSlides(plain, 100).join(" ")).toBe(plain); // nothing lost
    expect(allSlides("x".repeat(450), 200)).toHaveLength(3);
  });
  it("keeps count of slides over the limit instead of hiding them", () => {
    const text = Array.from({ length: 15 }, (_, i) => `S${i}`).join("\n\n");
    expect(allSlides(text)).toHaveLength(15);
    expect(slides(text)).toHaveLength(10);
  });
  it("knows right-to-left text", () => {
    expect(isRtl("“آج کی بات”")).toBe(true);
    expect(isRtl("Hello آج")).toBe(false);
    expect(isRtl("123 🚀")).toBe(false);
  });
});

describe("csv export", () => {
  it("never lets a post become a spreadsheet formula", () => {
    const post = { id: "1", platform: "bluesky", kind: "post", text: '=HYPERLINK("https://x.example")', url: null, campaign: "@me", simulated: false, published_at: "2026-10-26T09:00:00Z", engagement: null, score: null } as PublishedPost;
    const row = toCsv([post]).split("\n")[1];
    expect(row).toContain(`"'=HYPERLINK(""https://x.example"")"`);
    expect(row).toContain(`"'@me"`);
    expect(bestSlots([post])).toHaveLength(0);
  });
});

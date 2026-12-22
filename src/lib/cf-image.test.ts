import { describe, expect, it } from "vitest";
import { cfImage, cfImageHtml } from "./cf-image";

describe("cfImage", () => {
  it("rewrites public img paths at one width per type", () => {
    expect(cfImage("/api/public/img/media/library/a.jpg", 1200)).toBe(
      "/cdn-cgi/image/width=1200,quality=80,format=auto/api/public/img/media/library/a.jpg",
    );
    expect(cfImage("https://plantedandsimple.com/api/public/img/ai-images/b.jpg", 600)).toContain("width=600");
  });
  it("rewrites supabase public storage", () => {
    expect(cfImage("https://abc.supabase.co/storage/v1/object/public/media/a.jpg", 1000)).toContain("/cdn-cgi/image/width=1000");
  });
  it("leaves paid pdfs, local assets and transformed urls alone", () => {
    expect(cfImage("/api/public/img/paid-pdfs/book.pdf", 1000)).toBe("/api/public/img/paid-pdfs/book.pdf");
    expect(cfImage("/recipes/a.jpg", 600)).toBe("/recipes/a.jpg");
    expect(cfImage("/cdn-cgi/image/width=600/x.jpg", 600)).toBe("/cdn-cgi/image/width=600/x.jpg");
    expect(cfImage(null, 600)).toBeUndefined();
  });
  it("rewrites blog html images only", () => {
    const out = cfImageHtml('<img src="/api/public/img/media/a.jpg"><img src="/local.jpg">');
    expect(out).toContain("width=1000,quality=80,format=auto/api/public/img/media/a.jpg");
    expect(out).toContain('src="/local.jpg"');
  });
});

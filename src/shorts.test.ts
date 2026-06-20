import { describe, expect, it } from "vitest";
import { isShortsPath, isShortsUrl, isYouTubeHost } from "./shorts";

describe("isYouTubeHost", () => {
  it("matches youtube domains", () => {
    expect(isYouTubeHost("youtube.com")).toBe(true);
    expect(isYouTubeHost("www.youtube.com")).toBe(true);
    expect(isYouTubeHost("m.youtube.com")).toBe(true);
  });

  it("does not match non-youtube domains", () => {
    expect(isYouTubeHost("notyoutube.com")).toBe(false);
    expect(isYouTubeHost("youtube.com.example.com")).toBe(false);
  });
});

describe("isShortsPath", () => {
  it("matches shorts video and channel paths", () => {
    expect(isShortsPath("/shorts/dQw4w9WgXcQ")).toBe(true);
    expect(isShortsPath("/@creator/shorts")).toBe(true);
  });

  it("does not match unrelated paths", () => {
    expect(isShortsPath("/watch")).toBe(false);
    expect(isShortsPath("/results")).toBe(false);
  });
});

describe("isShortsUrl", () => {
  it("matches absolute and relative youtube shorts urls", () => {
    expect(isShortsUrl("https://www.youtube.com/shorts/dQw4w9WgXcQ")).toBe(true);
    expect(isShortsUrl("/shorts/dQw4w9WgXcQ", "https://www.youtube.com/")).toBe(true);
  });

  it("rejects shorts-like urls outside youtube", () => {
    expect(isShortsUrl("https://example.com/shorts/dQw4w9WgXcQ")).toBe(false);
    expect(isShortsUrl("notaurl")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { SlidingWindowRateLimiter, TtlResponseCache } from "./cache-ratelimit";

describe("TtlResponseCache", () => {
  it("stores, retrieves, and expires entries by TTL", () => {
    let now = 1000;
    const cache = new TtlResponseCache<{ reply: string }>({
      ttlMs: 5000,
      maxEntries: 2,
      nowFn: () => now,
    });

    cache.set("k1", { reply: "answer 1" });
    expect(cache.get("k1")).toEqual({ reply: "answer 1" });

    now = 5999;
    expect(cache.get("k1")).toEqual({ reply: "answer 1" });

    now = 6001;
    expect(cache.get("k1")).toBeNull();
  });

  it("evicts oldest entry when exceeding maxEntries", () => {
    const cache = new TtlResponseCache<string>({
      ttlMs: 10000,
      maxEntries: 2,
      nowFn: () => 1000,
    });

    cache.set("a", "1");
    cache.set("b", "2");
    cache.set("c", "3");

    expect(cache.get("a")).toBeNull();
    expect(cache.get("b")).toBe("2");
    expect(cache.get("c")).toBe("3");
  });
});

describe("SlidingWindowRateLimiter", () => {
  it("allows up to limit requests per IP then returns retryAfterSeconds", () => {
    let now = 10_000;
    const limiter = new SlidingWindowRateLimiter({
      maxRequests: 3,
      windowMs: 60_000,
      nowFn: () => now,
    });

    expect(limiter.check("1.2.3.4").allowed).toBe(true);
    expect(limiter.check("1.2.3.4").allowed).toBe(true);
    expect(limiter.check("1.2.3.4").allowed).toBe(true);

    const blocked = limiter.check("1.2.3.4");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Other IP still allowed
    expect(limiter.check("5.6.7.8").allowed).toBe(true);

    // Window expires
    now = 71_000;
    expect(limiter.check("1.2.3.4").allowed).toBe(true);
  });
});

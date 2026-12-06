import { afterEach, describe, expect, test } from "bun:test";
import { asxOptionsProvider } from "./provider";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("expected a rejection");
}

describe("asxOptionsProvider misses", () => {
  test("a listing elsewhere is a quiet miss with no reason, so another source's reason stands", async () => {
    let calls = 0;
    globalThis.fetch = (async () => { calls += 1; return new Response("{}"); }) as unknown as typeof fetch;
    const error = await rejection(asxOptionsProvider.getOptionsChain!("AAPL", "NASDAQ"));
    expect((error as Error).name).toBe("ProviderMissError");
    expect((error as { reason?: string }).reason).toBeUndefined();
    expect(calls).toBe(0);
  });

  test("an ASX code with no listed options says so where the chain would be", async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({ data: { expiryGroups: { items: [] }, datesAvailable: {} } }))) as unknown as typeof fetch;
    const error = await rejection(asxOptionsProvider.getOptionsChain!("NOOPT.AX", ""));
    expect((error as Error).name).toBe("ProviderMissError");
    expect((error as Error).message).toStartWith("No data found");
    expect((error as { reason?: string }).reason).toBe("ASX lists no exchange-traded options for NOOPT");
  });
});

describe("asxOptionsProvider venues", () => {
  test("declares ASX, so Gloom builds that honour optionsVenues ask it for ASX chains", () => {
    expect(asxOptionsProvider.optionsVenues).toContain("ASX");
  });
});

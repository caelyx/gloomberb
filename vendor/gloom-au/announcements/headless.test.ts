import { expect, test } from "bun:test";
import type { HeadlessPaneContext } from "gloomberb/types/plugin";
import { resolveAsxCode } from "./headless";

const directory = async () => [{ code: "BHP" }, { code: "S32" }];
const host = (exchange?: string) => ({ resolveInstrument: async (symbol: string) => ({ symbol, exchange }) }) as unknown as HeadlessPaneContext;

test("a key that names the ASX reads as its code", async () => {
  expect(await resolveAsxCode("BHP.AX", host(), directory)).toBe("BHP");
  expect(await resolveAsxCode("BHP:XASX", host(), directory)).toBe("BHP");
});

// Held ASX rows sit under `BHP:XASX` or `BHP.AX`, so the host rarely knows a venue for a bare `BHP`.
test("a bare code no saved ticker places is read from the ASX directory", async () => {
  expect(await resolveAsxCode("BHP", host(), directory)).toBe("BHP");
  expect(await resolveAsxCode("bhp", {} as HeadlessPaneContext, directory)).toBe("BHP");
  expect(await resolveAsxCode("AAPL", host(), directory)).toBeNull();
});

test("a venue the host knows wins over the directory", async () => {
  expect(await resolveAsxCode("S32", host("JSE"), directory)).toBeNull();
  expect(await resolveAsxCode("S32", host("ASX"), directory)).toBe("S32");
});

test("without the directory a bare code is not guessed", async () => {
  expect(await resolveAsxCode("BHP", host(), async () => { throw new Error("offline"); })).toBeNull();
});

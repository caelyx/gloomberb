import { expect, test } from "bun:test";
import { ApiRequestError } from "../../../../api-client/errors";
import { fetchEstimates } from "./client";

test("a listing suffix names the venue without a listing lookup", async () => {
  const asked: string[] = [];
  // No market data is passed, so a symbol the suffix did not place would ask for an exchange.
  await expect(
    fetchEstimates("BHP.AX", "", {
      getCloudEstimateRevisions: async (symbol, exchange) => {
        asked.push(`${symbol}:${exchange}`);
        throw new ApiRequestError("Missing", 404);
      },
    }),
  ).rejects.toThrow();
  expect(asked).toEqual(["BHP:ASX"]);
  await expect(fetchEstimates("BHP.AX:NYSE", "", {
    getCloudEstimateRevisions: async () => { throw new Error("no request expected"); },
  })).rejects.toThrow("BHP.AX does not trade on NYSE.");
});

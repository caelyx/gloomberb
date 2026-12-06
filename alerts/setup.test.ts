import { expect, test } from "bun:test";
import { ANNOUNCEMENTS_TAB_ID } from "../announcements/pane";
import { FRANKING_TAB_ID } from "../franking/command";
import { alertTarget } from "./setup";

test("a fired alert opens the listing's own row, on the tab it is about", () => {
  expect(alertTarget({ code: "BHP", kind: "announcement" } as never)).toEqual({ symbol: "BHP:XASX", tabId: ANNOUNCEMENTS_TAB_ID });
  expect(alertTarget({ code: "CBA", kind: "dividend-date" } as never)).toEqual({ symbol: "CBA:XASX", tabId: FRANKING_TAB_ID });
});

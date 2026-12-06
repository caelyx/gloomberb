import type { ShortcutArgError } from "gloomberb/types/plugin";
import { parsePublicTickerKey } from "gloomberb/utils";
import { asxCodeFromSymbol } from "./asx";

/**
 * The ASX code a function's argument names: `BHP`, `BHP.AX`, or a picked
 * listing's key (`VAS:XWBO`), read as an ASX code since these functions are
 * ASX-only. Null for a symbol no ASX code can be (`VOD.L`, `^AXJO`).
 */
export function asxCodeFromArg(arg: string): string | null {
  const typed = arg.trim().toUpperCase();
  return asxCodeFromSymbol(typed) ?? asxCodeFromSymbol(parsePublicTickerKey(typed).symbol, "ASX");
}

/** Why a typed argument opens nothing in an ASX-only function, or null when it opens it. */
export function asxCodeArgError(prefix: string, arg: string): ShortcutArgError | null {
  const typed = arg.trim();
  if (!typed || asxCodeFromArg(typed)) return null;
  return { message: `${typed.toUpperCase()} is not an ASX code`, detail: `${prefix} takes an ASX code such as BHP or BHP.AX.` };
}

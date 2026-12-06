import type { GloomPluginContext, PaneSettingActionContext, PaneSettingsDef } from "gloomberb/types/plugin";
import { openElectricityKey, setOpenElectricityKey } from "./client";
import { OPEN_ELECTRICITY_KEY_SETTING } from "./openelectricity";

export const CLEAR_OPEN_ELECTRICITY_KEY_COMMAND = "au-markets:clear-openelectricity-key";
const CLEAR_LABEL = "Clear OpenElectricity API key";
const REMOVED = "OpenElectricity API key removed.";

type SettingsContext = Pick<GloomPluginContext, "configState" | "on" | "registerCommand" | "notify">;

/** Removes the key from the plugin's settings; set by `setupOpenElectricity`. */
let clearKey: (() => Promise<void>) | null = null;

const failureText = (error: unknown) => `Could not remove the OpenElectricity API key: ${error instanceof Error ? error.message : String(error)}`;

/**
 * The OpenElectricity key outside React: kept in step with the settings for
 * the chart series (a key added or removed without the NEM pane open), and a
 * command to remove it, since the setup form leaves a cleared optional field
 * as it was. Call once from `setup()`; returns the disposer.
 */
export function setupOpenElectricity(ctx: SettingsContext): () => void {
  const sync = () => setOpenElectricityKey(ctx.configState.get<string>(OPEN_ELECTRICITY_KEY_SETTING));
  sync();
  const dispose = ctx.on("config:changed", sync);
  clearKey = async () => {
    await ctx.configState.delete(OPEN_ELECTRICITY_KEY_SETTING);
    setOpenElectricityKey(null);
  };
  ctx.registerCommand({
    id: CLEAR_OPEN_ELECTRICITY_KEY_COMMAND,
    label: CLEAR_LABEL,
    description: "Remove the key from the Australian Markets settings; the NEM pane goes back to AEMO's figures alone",
    keywords: ["openelectricity", "api key", "remove", "clear", "nem", "rooftop solar", "battery"],
    category: "config",
    hidden: () => !openElectricityKey(),
    confirm: {
      title: "Clear the OpenElectricity API key?",
      body: ["The NEM pane, its chart series and `gloom fn NEM` stop asking OpenElectricity, and show AEMO's figures alone."],
      confirmLabel: "Clear key",
      tone: "danger",
    },
    async execute() {
      try {
        await clearKey!();
        ctx.notify({ body: REMOVED, type: "success" });
      } catch (error) {
        ctx.notify({ body: failureText(error), type: "error" });
      }
    },
  });
  return () => {
    clearKey = null;
    dispose();
  };
}

/** Clears the key from its settings row, saying there what stopped it. */
async function clearFromRow({ setRowNote, notify }: PaneSettingActionContext): Promise<void> {
  setRowNote?.({ status: "Clearing…", tone: "warning" });
  try {
    if (!clearKey) throw new Error("the plugin is not set up");
    await clearKey();
    // The row leaves with the key, so the toast says it was done.
    setRowNote?.(null);
    notify({ body: REMOVED, type: "success" });
  } catch (error) {
    const text = failureText(error);
    if (!setRowNote?.({ status: "Not cleared", text, tone: "negative" })) notify({ body: text, type: "error" });
  }
}

/** NEM's settings: a row to clear the OpenElectricity key while one is set, and nothing otherwise. */
export function nemPaneSettings(): PaneSettingsDef | null {
  if (!openElectricityKey()) return null;
  return {
    title: "NEM Electricity Settings",
    fields: [{
      key: "clearOpenElectricityKey",
      label: CLEAR_LABEL,
      type: "action",
      actionId: CLEAR_OPEN_ELECTRICITY_KEY_COMMAND,
      actionLabel: "Clear",
      description: "Stop asking OpenElectricity: the NEM pane, its chart series and `gloom fn NEM` show AEMO's figures alone.",
      action: clearFromRow,
    }],
  };
}

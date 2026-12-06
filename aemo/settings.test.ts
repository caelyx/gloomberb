import { afterEach, describe, expect, test } from "bun:test";
import type { PaneSettingActionContext, PaneSettingActionField, PaneSettingRowNote } from "gloomberb/types/plugin";
import { openElectricityKey, setOpenElectricityKey } from "./client";
import { OPEN_ELECTRICITY_KEY_SETTING } from "./openelectricity";
import { nemPaneSettings, setupOpenElectricity } from "./settings";

function setup(deleteKey: (key: string) => Promise<void>) {
  const values = new Map<string, unknown>([[OPEN_ELECTRICITY_KEY_SETTING, "key-1"]]);
  const ctx = {
    configState: {
      get: <T,>(key: string) => (values.get(key) ?? null) as T | null,
      delete: async (key: string) => { await deleteKey(key); values.delete(key); },
    },
    on: () => () => {},
    registerCommand: () => {},
    notify: () => {},
  };
  return { values, dispose: setupOpenElectricity(ctx as never) };
}

function actionContext() {
  const notes: Array<PaneSettingRowNote | null> = [];
  const notices: string[] = [];
  const context = {
    setRowNote: (note: PaneSettingRowNote | null) => { notes.push(note); return true; },
    notify: (notification: { body: string }) => { notices.push(notification.body); },
  } as unknown as PaneSettingActionContext;
  return { context, notes, notices };
}

const clearField = () => nemPaneSettings()?.fields[0] as PaneSettingActionField;

afterEach(() => setOpenElectricityKey(null));

describe("NEM pane settings", () => {
  test("have nothing to show without a key", () => {
    setOpenElectricityKey(null);
    expect(nemPaneSettings()).toBeNull();
  });

  test("clear the key from an action row, and say so once the row has gone", async () => {
    const { values, dispose } = setup(async () => {});
    expect(clearField()).toMatchObject({ type: "action", label: "Clear OpenElectricity API key" });
    const { context, notes, notices } = actionContext();
    await clearField().action(context);
    expect(values.has(OPEN_ELECTRICITY_KEY_SETTING)).toBe(false);
    expect(openElectricityKey()).toBeNull();
    expect(notes).toEqual([{ status: "Clearing…", tone: "warning" }, null]);
    expect(notices).toEqual(["OpenElectricity API key removed."]);
    expect(nemPaneSettings()).toBeNull();
    dispose();
  });

  test("say on the row why the key could not be cleared", async () => {
    const { values, dispose } = setup(async () => { throw new Error("disk full"); });
    const { context, notes, notices } = actionContext();
    await clearField().action(context);
    expect(values.has(OPEN_ELECTRICITY_KEY_SETTING)).toBe(true);
    expect(notes.at(-1)).toEqual({ status: "Not cleared", text: "Could not remove the OpenElectricity API key: disk full", tone: "negative" });
    expect(notices).toEqual([]);
    dispose();
  });
});

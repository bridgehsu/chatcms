/** 插件脚本编辑页 ↔ Topbar 事件 */

export type ScriptPkgTopbarBusy =
  | "save"
  | "newfile"
  | "rename"
  | "delete"
  | null;

export const SCRIPT_PKG_SAVE_EVENT = "script-pkg:save";
export const SCRIPT_PKG_TOPBAR_REQUEST = "script-pkg:topbar-request";
export const SCRIPT_PKG_TOPBAR_STATE = "script-pkg:topbar-state";

export const emitScriptPkgTopbar = (
  busy: ScriptPkgTopbarBusy,
  dirty: boolean,
) => {
  window.dispatchEvent(
    new CustomEvent(SCRIPT_PKG_TOPBAR_STATE, {
      detail: { busy, dirty },
    }),
  );
};

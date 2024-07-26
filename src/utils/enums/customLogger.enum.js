const LOGGER_INVOKER = Object.freeze({
  HOME_TAB: "homeTab",
  MESSAGE_SHORTCUT: "messageShortcut",
  GLOBAL_SHORTCUT: "globalShortcut",
  COMMAND: "command",
  MODAL: "modal",
  IM: "im",
  GROUP: "group",
  CHANNEL: "channel",
  CUSTOM_ACTION: "alfredCustomAction",
})

const LOGGER_ACTION = Object.freeze({
  EXECUTE: "execute",
  RESULT: "result",
  CLICK: "click",
  ADD: "add",
  SAVE: "save",
  SAVED: "saved",
  EDIT: "edit",
  UPDATE: "update",
  UPDATED: "updated",
  DELETE: "delete",
  DELETE_CONFIRMED: "deleteConfirmed",
  DELETED: "deleted",
  BACK: "back",
  CHAT: "chat",
  ASK: "ask",
  MANAGE_PLAN: "managePlan",
  FREE_TEXT: "freeText",
  RATE: "rate",
  SUCCESS: "success",
})

const LOGGER_STEP = Object.freeze({
  MAIN: "main",
  CONTEXT: "context",
  REQUEST: "request",
  THINKING: "thinking",
  RESPONSE: "response",
  REPORT_BUG: "reportBug",
})

module.exports = { LOGGER_INVOKER, LOGGER_ACTION, LOGGER_STEP }

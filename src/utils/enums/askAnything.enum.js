/**
 * @description "Enum" containing Message Contexts.
 */
const MessageContext = Object.freeze({
  MESSAGE_AND_RESPONSE: "message_and_response",
  UNREAD_MESSAGES: "unread_messages",
  LAST_7_DAYS: "last_7_days",
  LATEST_MESSAGES: "latest_message",
  THIS_MESSAGE: "this_message",
  THIS_RESPONSE: "this_response",
  CUSTOM_DATES: "custom_dates",
})

/**
 * @description "Enum" containing AskAnything Types.
 */
const AskAnythingType = Object.freeze({
  COMMAND: "command",
  MESSAGE: "message",
  GLOBAL: "global",
})

/**
 * @description "Enum" containing AskAnything Options.
 */
const SelectedOption = Object.freeze({
  ASK: "ask",
  CHAT: "chat",
  CUSTOM_ACTIONS: "custom_actions",
  ELABORATE: "elaborate",
  TRANSLATE: "translate",
  REFINE: "refine",
  SUMMARIZE: "summarize",
})

const Sentiments = Object.freeze({
  AWESOME: "awesome",
  GOOD: "good",
  OKAY: "okay",
  POOR: "poor",
  UNHELPFUL: "unhelpful",
  BUG: "bug",
})

const SendingOptions = Object.freeze({
  CLOSE: "close_modal",
  NEW_MESSAGE: "send_new_message",
  THREAD_RESPONSE: "send_threaded_response",
  REMINDER: "reminder_dm",
  PRIVATE_REMINDER: "reminder_private",
})

module.exports = { MessageContext, AskAnythingType, SelectedOption, SendingOptions, Sentiments }

const { MessageContext } = require("./enums/askAnything.enum")

const ASK_ANYTHING_MESSAGE_OPTIONS = [
  { text: { type: "plain_text", text: "This message" }, value: MessageContext.THIS_MESSAGE },
  {
    text: { type: "plain_text", text: "This message and responses" },
    value: MessageContext.MESSAGE_AND_RESPONSE,
  },
]

const ASK_ANYTHING_RESPONSE_OPTIONS = [
  { text: { type: "plain_text", text: "This response" }, value: MessageContext.THIS_RESPONSE },
  ...ASK_ANYTHING_MESSAGE_OPTIONS,
]

const ASK_ANYTHING_MESSAGE_RESPONSE_OPTIONS = [
  {
    text: { type: "plain_text", text: "Unread messages (and responses)" },
    value: MessageContext.UNREAD_MESSAGES,
  },
  {
    text: { type: "plain_text", text: "Last 7 days" },
    value: MessageContext.LAST_7_DAYS,
  },
  {
    text: { type: "plain_text", text: "Latest message (and responses)" },
    value: MessageContext.LATEST_MESSAGES,
  },
]

module.exports = { ASK_ANYTHING_MESSAGE_OPTIONS, ASK_ANYTHING_RESPONSE_OPTIONS, ASK_ANYTHING_MESSAGE_RESPONSE_OPTIONS }

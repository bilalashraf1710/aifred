const {
  AllMiddlewareArgs,
  SlackEventMiddlewareArgs,
  SlackShortcutMiddlewareArgs,
  SlackViewMiddlewareArgs,
  StringIndexed,
} = require("@slack/bolt")
const { invokeAgainstTarget } = require("../services/langChain")
const { getRandomWaitingMessage } = require("../utils/message")
const { AIfredChatModal } = require("../utils/blocks/aifredChatBlock")
const { chatAIfred } = require("../services/chat")

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfred({ event, client, say }) {
  const { text, channel, ts, thread_ts } = event
  const thread = thread_ts || ts

  const response = await chatAIfred({ text, channel, threadTS: thread, client })
  const value = typeof response === "string" ? { text: response } : response
  await say({ thread_ts: thread, channel, ...value })
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredModify({ event, message, client, say }) {}

/**
 * @param {SlackShortcutMiddlewareArgs & AllMiddlewareArgs<StringIndexed>} shortcut
 */
async function chatWithAIfredShortcut({ ack, client, shortcut }) {
  await ack()
  await client.views.open({ trigger_id: shortcut.trigger_id, view: AIfredChatModal })
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs<StringIndexed>} view
 */
async function chatWithAIfredView({ ack, client, view, context, body }) {
  await ack()

  const text = view.state.values.textarea_block.textarea.value

  const dm = await client.conversations.open({ users: context.userId })
  const channel = dm.channel?.id

  const message = await client.chat.postMessage({ channel, text, as_user: true, username: body.user.name })

  const response = await chatAIfred({ text, channel, threadTS: message.ts, client })
  const value = typeof response === "string" ? { text: response } : response
  await client.chat.postMessage({ thread_ts: message.ts, channel, ...value })
}

module.exports = { chatWithAIfred, chatWithAIfredShortcut, chatWithAIfredView }

const {
  AllMiddlewareArgs,
  SlackEventMiddlewareArgs,
  SlackShortcutMiddlewareArgs,
  SlackViewMiddlewareArgs,
  StringIndexed,
} = require("@slack/bolt")
const { AIfredChatModal } = require("../utils/blocks/aifredChatBlock")
const { chatAIfred, deleteChatAIfred } = require("../services/chat")

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfred({ event, client }) {
  if (event.type === "message" && event.channel_type !== "im") return

  const { text, channel, ts, thread_ts } = event
  const thread = thread_ts || ts

  await chatAIfred({ text, channel, threadTS: thread, client })
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredModify({ event, client, context }) {
  const { channel } = event
  const { thread_ts, ts, text, subtype } = event.message
  const threadTS = thread_ts || ts
  if (text === event.previous_message.text) return

  if (text === "This message was deleted." && subtype === "tombstone") {
    await deleteChatAIfred({ channel, thread_ts: threadTS, context, client })
    return
  }

  console.log("[chatWithAIfredModify]", "updating")
  await deleteChatAIfred({ channel, thread_ts: threadTS, ts, context, client })

  await chatAIfred({ text, channel, threadTS, client })
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredDelete({ event, client, context }) {
  const { channel } = event
  const { thread_ts, ts, bot_id } = event.previous_message
  const threadTS = thread_ts || ts

  if (bot_id) return
  console.log("[ChatWithAIfredDelete] ", "deleting")
  await deleteChatAIfred({ channel, thread_ts: threadTS, ts, context, client })
}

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
async function chatWithAIfredView({ ack, client, view, context }) {
  await ack()

  const dm = await client.conversations.open({ users: context.userId })
  const channel = dm.channel?.id
  const text = view.state.values.textarea_block.textarea.value

  await client.chat.postMessage({ channel, text, token: context.userToken })
}

module.exports = { chatWithAIfred, chatWithAIfredModify, chatWithAIfredDelete, chatWithAIfredShortcut, chatWithAIfredView }

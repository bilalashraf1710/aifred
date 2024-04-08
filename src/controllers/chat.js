const {
  AllMiddlewareArgs,
  SlackEventMiddlewareArgs,
  SlackShortcutMiddlewareArgs,
  SlackViewMiddlewareArgs,
  StringIndexed,
} = require("@slack/bolt")
const { AIfredChatModal } = require("../utils/blocks/aifredChatBlocks")
const { chatAIfred, deleteChatAIfred } = require("../services/chat")

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfred({ event, logger, context, client }) {
  try {
    logger.info("ChatWithAIfred - chatting with bot", event)
    if (event.type === "message" && event.channel_type !== "im") return

    const { text, channel, ts, thread_ts } = event
    const thread = thread_ts || ts

    logger.info("ChatWithAIfred - thread", thread)

    await chatAIfred({ text, channel, threadTS: thread, context, logger, client })
  } catch (err) {
    logger.info("ChatWithAIfred - Error", err)
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredModify({ event, client, logger, context }) {
  try {
    logger.info("chatWithAIfredModify - updating a chat message")
    const { channel } = event
    const { thread_ts, ts, text, subtype } = event.message
    const threadTS = thread_ts || ts

    if (text === event.previous_message.text) return
    if (text === "This message was deleted." && subtype === "tombstone") {
      logger.debug("ChatWithAIfredModify", `Deleting the base message for channel ${channel} and thread ${threadTS}`)
      await deleteChatAIfred({ channel, thread_ts: threadTS, context, logger, client })
      return
    }

    await deleteChatAIfred({ channel, thread_ts: threadTS, ts, context, logger, client })
    await chatAIfred({ text, channel, threadTS, logger, context, client })
  } catch (error) {
    logger.info("chatWithAIfredModify - Error: ", error)
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredDelete({ event, client, context, logger }) {
  try {
    logger.info("chatWithAIfredDelete - deleting a chat message with bot")

    const { channel } = event
    const { thread_ts, ts, bot_id } = event.previous_message
    const threadTS = thread_ts || ts

    if (bot_id) return
    await deleteChatAIfred({ channel, thread_ts: threadTS, ts, context, logger, client })
  } catch (error) {
    logger.info("chatWithAIfredDelete - Error: ", error)
  }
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
async function chatWithAIfredView({ ack, client, view, logger, context }) {
  logger.info("chatWithAIfredView - creating a message from chat global shortcut")

  await ack()

  const dm = await client.conversations.open({ users: context.userId })
  const channel = dm.channel?.id
  const text = view.state.values.textarea_block.textarea.value

  logger.info(`chatWithAIfredView - Starting chat with user ${context.userId} in dm`)
  await client.chat.postMessage({ channel, text, token: context.userToken })
}

module.exports = { chatWithAIfred, chatWithAIfredModify, chatWithAIfredDelete, chatWithAIfredShortcut, chatWithAIfredView }

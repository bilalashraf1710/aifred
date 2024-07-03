const { AllMiddlewareArgs, SlackEventMiddlewareArgs, SlackShortcutMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { AIfredChatModal } = require("../utils/blocks/aifredChatBlocks")
const { chatAIfred, deleteChatAIfred } = require("../services/slack/chat.service")

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs} message
 */
async function chatWithAIfred({ event, logger, context, client }) {
  try {
    logger.info("", {
      message: "ChatWithAIfred - chatting with bot",
      section: "message",
      userId: context.userId,
    })

    const { text, channel, ts, thread_ts } = event
    const thread = thread_ts || ts
    logger.info("", {
      message: "ChatWithAIfred - chatting with bot",
    })

    await chatAIfred({ text, channel, threadTS: thread, context, logger, client })
  } catch (e) {
    logger.info("ChatWithAIfred - Error", e)
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredModify({ event, client, logger, context }) {
  try {
    logger.info("", {
      message: "chatWithAIfredModify - Updating a chat message",
      section: "message",
      userId: context.userId,
    })
    const { channel } = event
    const { thread_ts, ts, text, subtype } = event.message
    const threadTS = thread_ts || ts

    if (text === event.previous_message.text) {
      logger.info("chatWithAIfredModify - No update as there is no user update to message")
      return
    }

    if (text === "This message was deleted." && subtype === "tombstone") {
      logger.debug("ChatWithAIfredModify", `Deleting the thread ${threadTS} for parent message in channel ${channel}`)
      await deleteChatAIfred({ channel, thread_ts: threadTS, context, logger, client })
      return
    }

    await deleteChatAIfred({ channel, thread_ts: threadTS, ts, context, logger, client })
    await chatAIfred({ text, channel, threadTS, logger, context, client })
  } catch (e) {
    logger.info("chatWithAIfredModify - Error: ", e)
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredDelete({ event, client, context, logger }) {
  try {
    logger.info("", {
      message: "chatWithAIfredDelete - Deleting a chat message with bot",
      section: "message",
      userId: context.userId,
    })
    const { channel } = event
    const { thread_ts, ts } = event.previous_message
    const threadTS = thread_ts || ts

    await deleteChatAIfred({ channel, thread_ts: threadTS, ts, context, logger, client })
  } catch (e) {
    logger.info("chatWithAIfredDelete - Error: ", e)
  }
}

/**
 * @param {SlackShortcutMiddlewareArgs & AllMiddlewareArgs<StringIndexed>} shortcut
 */
async function chatWithAIfredShortcut({ ack, client, logger, shortcut, context }) {
  try {
    logger.info("", {
      message: "chatWithAIfredShortcut - Opening modal for chat",
      section: "shortcut",
      userId: context.userId,
    })
    await ack()

    await client.views.open({ trigger_id: shortcut.trigger_id, view: AIfredChatModal })
  } catch (e) {
    logger.warn("chatWithAIfredShortcut - Error: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs<StringIndexed>} view
 */
async function chatWithAIfredView({ ack, client, view, logger, context }) {
  try {
    logger.info("", {
      message: "chatWithAIfredView - Starting chat with user",
      section: "view",
      userId: context.userId,
    })

    await ack()

    const dm = await client.conversations.open({ users: context.userId })
    const text = view.state.values.textarea_block.textarea.value

    await client.chat.postMessage({ channel: dm.channel?.id || "", text, token: context.userToken })
  } catch (e) {
    logger.warn("chatWithAIfredView - Error: ", e)
  }
}

module.exports = { chatWithAIfred, chatWithAIfredModify, chatWithAIfredDelete, chatWithAIfredShortcut, chatWithAIfredView }

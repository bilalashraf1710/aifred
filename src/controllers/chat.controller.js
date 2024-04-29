const { AllMiddlewareArgs, SlackEventMiddlewareArgs, SlackShortcutMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { AIfredChatModal } = require("../utils/blocks/aifredChatBlocks")
const { chatAIfred, deleteChatAIfred } = require("../services/slack/chat.service")

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs} message
 */
async function chatWithAIfred({ event, logger, context, client }) {
  try {
    logger.info("ChatWithAIfred - chatting with bot", event)

    if (event.headers["X-Slack-Retry-Num"]) {
      logger.info("Retry Header found")
      return {
        statusCode: 200,
        body: "",
      }
    }
    const { text, channel, ts, thread_ts } = event
    const thread = thread_ts || ts

    await chatAIfred({ text, channel, threadTS: thread, context, logger, client })
  } catch (error) {
    logger.info("ChatWithAIfred - Error", error)
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredModify({ event, client, logger, context }) {
  try {
    logger.info("chatWithAIfredModify - Updating a chat message", event)

    if (event.headers["X-Slack-Retry-Num"]) {
      logger.info("Retry Header found")
      return {
        statusCode: 200,
        body: "",
      }
    }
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
  } catch (error) {
    logger.info("chatWithAIfredModify - Error: ", error)
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredDelete({ event, client, context, logger }) {
  try {
    logger.info("chatWithAIfredDelete - Deleting a chat message with bot", event)

    if (event.headers["X-Slack-Retry-Num"]) {
      logger.info("Retry Header found")
      return {
        statusCode: 200,
        body: "",
      }
    }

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
  try {
    logger.info("chatWithAIfredShortcut - Opening modal for chat")

    await ack()
    await client.views.open({ trigger_id: shortcut.trigger_id, view: AIfredChatModal })
  } catch (error) {
    logger.warn("chatWithAIfredShortcut - Error: ", error)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs<StringIndexed>} view
 */
async function chatWithAIfredView({ ack, client, view, logger, context }) {
  try {
    logger.info(`chatWithAIfredView - Starting chat with user ${context.userId} in dm`)

    await ack()

    const dm = await client.conversations.open({ users: context.userId })
    const text = view.state.values.textarea_block.textarea.value

    await client.chat.postMessage({ channel: dm.channel?.id || "", text, token: context.userToken })
  } catch (error) {
    logger.warn("chatWithAIfredView - Error: ", error)
  }
}

module.exports = { chatWithAIfred, chatWithAIfredModify, chatWithAIfredDelete, chatWithAIfredShortcut, chatWithAIfredView }

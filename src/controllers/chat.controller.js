const { AllMiddlewareArgs, SlackEventMiddlewareArgs } = require("@slack/bolt")
const { chatAIfred, deleteChatAIfred } = require("../services/slack/chat.service")
const { LOGGER_ACTION, LOGGER_INVOKER } = require("../utils/enums/customLogger.enum")

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs} message
 */
async function chatWithAIfred({ event, logger, context, client }) {
  try {
    const { teamId, userId } = context
    logger.info("", {
      message: "ChatWithAIfred - chatting with bot",
      section: "message",
      userId,
    })

    logger.logEvent({
      event: event.type === "message" ? "alfredChat" : "alfredChannelMention",
      teamId,
      distinct_id: userId,
      functionName: "chatWithAIfred",
      invoker: event.type === "message" ? LOGGER_INVOKER.IM : LOGGER_INVOKER.CHANNEL,
      action: LOGGER_ACTION.EXECUTE,
    })

    const { text, channel, ts, thread_ts } = event
    const thread = thread_ts || ts
    logger.info("", {
      message: "ChatWithAIfred - chatting with bot",
    })

    await chatAIfred({ text, channel, threadTS: thread, context, logger, client })
  } catch (e) {
    logger.error("ChatWithAIfred - Error", e)
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredModify({ event, client, logger, context }) {
  try {
    const { teamId } = context
    const userId = context?.userId || event?.message?.user

    logger.info("", {
      message: "chatWithAIfredModify - Updating a chat message",
      section: "message",
      userId,
    })

    logger.logEvent({
      event: "alfredChat",
      teamId,
      distinct_id: userId,
      functionName: "chatWithAIfredModify",
      invoker: LOGGER_INVOKER.IM,
      action: LOGGER_ACTION.EDIT,
    })

    const { channel } = event
    const { thread_ts, ts, text, subtype } = event.message
    const threadTS = thread_ts || ts

    if (text === event.previous_message.text) {
      logger.info("chatWithAIfredModify - No update as there is no user update to message")
      return
    }

    if (text === "This message was deleted." && subtype === "tombstone") {
      logger.info("ChatWithAIfredModify", `Deleting the thread ${threadTS} for parent message in channel ${channel}`)
      await deleteChatAIfred({ channel, thread_ts: threadTS, context, logger, client })
      return
    }

    await deleteChatAIfred({ channel, thread_ts: threadTS, ts, context, logger, client })
    await chatAIfred({ text, channel, threadTS, logger, context, client })
  } catch (e) {
    logger.error("chatWithAIfredModify - Error: ", e)
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredDelete({ event, client, context, logger, body }) {
  try {
    const { teamId } = context
    const userId = body?.authorizations[0].user_id

    logger.info("", {
      message: "chatWithAIfredDelete - Deleting a chat message with bot",
      section: "message",
      userId,
    })

    logger.logEvent({
      event: "alfredChat",
      teamId,
      distinct_id: userId,
      functionName: "chatWithAIfredDelete",
      invoker: LOGGER_INVOKER.IM,
      action: LOGGER_ACTION.DELETE,
    })

    const { channel } = event
    const { thread_ts, ts } = event.previous_message
    const threadTS = thread_ts || ts

    await deleteChatAIfred({ channel, thread_ts: threadTS, ts, context, logger, client })
  } catch (e) {
    logger.error("chatWithAIfredDelete - Error: ", e)
  }
}

module.exports = { chatWithAIfred, chatWithAIfredModify, chatWithAIfredDelete }

const { AllMiddlewareArgs, SlackEventMiddlewareArgs, SlackShortcutMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { AIfredChatModal } = require("../utils/blocks/aifredChatBlocks")
const { chatAIfred, deleteChatAIfred } = require("../services/slack/chat.service")
const SentryService = require("../services/sentry.service")
const Mixpanel = require("../services/mixpanel.service")

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs} message
 */
async function chatWithAIfred({ event, logger, context, client }) {
  try {
    Mixpanel.track("message", { message: "chatting with bot" })
    SentryService.captureEventWrapper({
      message: "chatting with bot",
      section: "message",
      userId: context.userId,
    })
    logger.info("ChatWithAIfred - chatting with bot", event)

    const { text, channel, ts, thread_ts } = event
    const thread = thread_ts || ts
    SentryService.captureMessage("chatting with bot")
    Mixpanel.track("chatting with bot")

    await chatAIfred({ text, channel, threadTS: thread, context, logger, client })
  } catch (e) {
    logger.info("ChatWithAIfred - Error", e)
    SentryService.captureException("ChatWithAIfred - Error", e)
    Mixpanel.track("Error", { message: `ChatWithAIfred - Error: ${e}` })
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredModify({ event, client, logger, context }) {
  try {
    logger.info("chatWithAIfredModify - Updating a chat message", event)
    Mixpanel.track("message", { message: "Updating a chat message" })
    SentryService.captureEventWrapper({
      message: "Updating a chat message",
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

    Mixpanel.track("Updating a chat message")
    SentryService.captureMessage("Updating a chat message")
    await deleteChatAIfred({ channel, thread_ts: threadTS, ts, context, logger, client })
    await chatAIfred({ text, channel, threadTS, logger, context, client })
  } catch (e) {
    logger.info("chatWithAIfredModify - Error: ", e)
    SentryService.captureException("chatWithAIfredModify - Error: ", e)
    Mixpanel.track("Error", { message: `chatWithAIfredModify - Error: ${e}` })
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfredDelete({ event, client, context, logger }) {
  try {
    logger.info("chatWithAIfredDelete - Deleting a chat message with bot", event)
    Mixpanel.track("message", { message: "Deleting a chat message with bot" })
    SentryService.captureEventWrapper({
      message: "Deleting a chat message with bot",
      section: "message",
      userId: context.userId,
    })
    const { channel } = event
    const { thread_ts, ts } = event.previous_message
    const threadTS = thread_ts || ts

    Mixpanel.track("Deleting a chat message")
    SentryService.captureMessage("Deleting a chat message")
    await deleteChatAIfred({ channel, thread_ts: threadTS, ts, context, logger, client })
  } catch (e) {
    logger.info("chatWithAIfredDelete - Error: ", e)
    SentryService.captureException("chatWithAIfredDelete - Error: ", e)
    Mixpanel.track("Error", { message: `chatWithAIfredDelete - Error:  ${e}` })
  }
}

/**
 * @param {SlackShortcutMiddlewareArgs & AllMiddlewareArgs<StringIndexed>} shortcut
 */
async function chatWithAIfredShortcut({ ack, client, logger, shortcut, context }) {
  try {
    logger.info("chatWithAIfredShortcut - Opening modal for chat")
    Mixpanel.track("shortcut", { message: "Opening modal for chat" })
    SentryService.captureEventWrapper({
      message: "Opening modal for chat",
      section: "shortcut",
      userId: context.userId,
    })
    await ack()

    Mixpanel.track("Opening modal for chat")
    SentryService.captureMessage("Opening modal for chat")
    await client.views.open({ trigger_id: shortcut.trigger_id, view: AIfredChatModal })
  } catch (e) {
    logger.warn("chatWithAIfredShortcut - Error: ", e)
    SentryService.captureException("chatWithAIfredShortcut - Error: ", e)
    Mixpanel.track("Error", { message: `chatWithAIfredShortcut - Error:  ${e}` })
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs<StringIndexed>} view
 */
async function chatWithAIfredView({ ack, client, view, logger, context }) {
  try {
    logger.info(`chatWithAIfredView - Starting chat with user ${context.userId} in dm`)
    Mixpanel.track("view", { message: "Starting chat with user" })
    SentryService.captureEventWrapper({
      message: "Starting chat with user",
      section: "view",
      userId: context.userId,
    })
    await ack()

    const dm = await client.conversations.open({ users: context.userId })
    const text = view.state.values.textarea_block.textarea.value

    SentryService.captureMessage("Starting chat with user")
    Mixpanel.track("Starting chat with user")

    await client.chat.postMessage({ channel: dm.channel?.id || "", text, token: context.userToken })
  } catch (e) {
    logger.warn("chatWithAIfredView - Error: ", e)
    SentryService.captureException("chatWithAIfredView - Error: ", e)
    Mixpanel.track("Error", { message: `chatWithAIfredView - Error:  ${e}` })
  }
}

module.exports = { chatWithAIfred, chatWithAIfredModify, chatWithAIfredDelete, chatWithAIfredShortcut, chatWithAIfredView }

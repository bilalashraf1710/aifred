const { AllMiddlewareArgs, SlackEventMiddlewareArgs } = require("@slack/bolt")
const { deleteChatAIfred } = require("../services/slack/chat.service")
const SentryService = require("../services/sentry.service")
const Mixpanel = require("../services/mixpanel.service")

/**
 * @description middleware to filter no direct or app mention messages
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs} param
 */
async function userDirectMessage({ event, logger, next }) {
  const { type, channel_type } = event
  logger.info(`userDirectMessage Middleware - type: ${type} and channelType: ${channel_type}`)
  SentryService.captureMessage(`userDirectMessage Middleware - type: ${type} and channelType: ${channel_type}`)

  if (type === "message" && channel_type !== "im") {
    logger.warn("userDirectMessage Middleware - Exiting because no direct message with bot")
    Mixpanel.track("Error", { message: `userDirectMessage Middleware - Exiting because no direct message with bot` })
    SentryService.captureException("userDirectMessage Middleware - Exiting because no direct message with bot", e)

    return
  }
  await next()
}

/**
 * @description middleware to filter bot messages
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs} param
 */
async function noBotMessages({ event, logger, next }) {
  logger.info(`noBotMessages Middleware - subtype: ${event.subtype}`)
  SentryService.captureMessage(`noBotMessages Middleware - subtype: ${event.subtype}`)

  const botMessage = event.subtype && event.subtype === "bot_message"
  const deletedBotMessage = event.subtype && event.subtype === "message_deleted" && !!event.previous_message.bot_id
  if (botMessage || deletedBotMessage) {
    logger.warn("noBotMessages Middleware - Exiting because of bot_message")
    Mixpanel.track("Error", { message: `noBotMessages Middleware - Exiting because of bot_message` })
    SentryService.captureException("noBotMessages Middleware - Exiting because of bot_message")

    return
  }
  await next()
}

/**
 * @description middleware to filter bot messages
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs} param
 */
async function noUpdateMessage({ event, logger, client, context, next }) {
  logger.info(`noUpdateMessage Middleware - subtype: ${event.subtype}`)
  SentryService.captureMessage(`noUpdateMessage Middleware - subtype: ${event.subtype}`)

  const channel = event.channel
  const { subtype, thread_ts, ts } = event.message || {}

  const currentText = event.message && event.message.text
  const previousText = event.previous_message && event.previous_message.text

  if (currentText && previousText && currentText === previousText) {
    SentryService.captureMessage("noUpdateMessage Middleware - No update as there is no user update to message")
    logger.info("noUpdateMessage Middleware - No update as there is no user update to message")
    return
  }

  if (currentText === "This message was deleted." && subtype === "tombstone") {
    const threadTS = thread_ts || ts
    logger.debug("noUpdateMessage Middleware", `Deleting the thread ${threadTS} for parent message in channel ${channel}`)
    await deleteChatAIfred({ channel, thread_ts: threadTS, context, logger, client })
    return
  }

  await next()
}
/**
 * @description middleware to filter aifred deleted messages
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs} param
 */
async function noDeleteMessagesByBot({ event, logger, next }) {
  const metadata = event.previous_message?.metadata
  SentryService.captureMessage(`noAIfredDeletedMessages Middleware - metadata: ${metadata?.event_payload}`)
  logger.info(`noAIfredDeletedMessages Middleware - metadata: ${metadata?.event_payload}`)
  const isMessageDeletedMetadata = metadata && metadata.event_type === "message_deleted"
  const isMessageDeletedByAIfred = metadata && metadata.event_payload.deletedBy === "aifred"
  if (isMessageDeletedMetadata && isMessageDeletedByAIfred) {
    logger.warn("noAIfredDeletedMessages Middleware - Exiting because the message was deleted by aifred")
    Mixpanel.track("Error", { message: "noAIfredDeletedMessages Middleware - Exiting because the message was deleted by aifred" })
    SentryService.captureException("noAIfredDeletedMessages Middleware - Exiting because the message was deleted by aifred")

    return
  }
  await next()
}
const messageMiddlewares = [userDirectMessage, noBotMessages]
module.exports = { messageMiddlewares, noUpdateMessage, noDeleteMessagesByBot }

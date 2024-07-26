const { SlackEventMiddlewareArgs, AllMiddlewareArgs } = require("@slack/bolt")
const { installationRepository } = require("../repositories/installation.repository")
const { unauthorizeBlock, unauthorizeModal } = require("../utils/blocks/unauthorizeUserBlocks")
const { customLogger } = require("../services/customLogger.service")
const { LOGGER_INVOKER } = require("../utils/enums/customLogger.enum")
const { getTextFromBlocks } = require("../utils/slack")

const authMiddlewareExecution = async (teamId, userId, isHome = false) => {
  if (!userId) return false

  customLogger.info("", {
    message: `Checking for installation for teamId ${teamId} and userId: ${userId}`,
  })
  const items = await installationRepository.query({ id: teamId, userId })

  if (items.length) return true
  if (isHome) return false

  throw new Error(`\nauthMiddlewareExecution Middleware - user ${userId} installation not found`)
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs}
 */
async function useAuthMiddlewareForCommandAndShortcut({ context, client, next, logger, body, ack, event }) {
  let teamId, userId
  try {
    customLogger.info("", {
      message: `Entered useAuthMiddlewareForCommandAndShortcut middleware`,
    })

    await ack()
    teamId = context?.teamId
    userId = context?.userId || event?.message?.user
    const isValidUser = await authMiddlewareExecution(teamId, userId)
    if (!isValidUser) return
    await next()
  } catch (err) {
    if (!err.message.includes("installation not found")) {
      logger.error("Error Occurred - useAuthMiddlewareForCommandAndShortcut: ", err)
      return
    }

    logger.warn("Warning Occurred - useAuthMiddlewareForCommandAndShortcut: ", err)
    logger.info("", {
      message: `opening authorize modal`,
    })
    await client.views.open({ trigger_id: body.trigger_id, view: unauthorizeModal })

    customLogger.logEvent({
      event: "alfredAuthorize",
      teamId,
      distinct_id: userId,
      functionName: "useAuthMiddlewareForCommandAndShortcut",
      invoker: body.command
        ? LOGGER_INVOKER.COMMAND
        : body.type === "shortcut"
          ? LOGGER_INVOKER.GLOBAL_SHORTCUT
          : LOGGER_INVOKER.MESSAGE_SHORTCUT,
    })
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs}
 */
async function useAuthMiddlewareForChatAndMention({ context, client, next, logger, event }) {
  let userId, teamId
  try {
    customLogger.info("", {
      message: `Entered useAuthMiddlewareForChatAndMention middleware`,
    })

    teamId = context.teamId
    userId = context.userId || event.message.user
    const isValidUser = await authMiddlewareExecution(teamId, userId)
    if (!isValidUser) return
  } catch (err) {
    try {
      if (!err.message.includes("installation not found")) {
        logger.error("Error Occurred - useAuthMiddlewareForCommandAndShortcut: ", err)
        return
      }

      logger.warn("Warning Occurred - useAuthMiddlewareForChatAndMention: ", err)

      const { userId } = context
      const dm = await client.conversations.open({ users: userId })
      const channel = dm.channel?.id || ""

      logger.info("", {
        message: `Sending authorize ephemeral message`,
      })

      const text = getTextFromBlocks(unauthorizeBlock)
      await client.chat.postEphemeral({ user: userId, channel, blocks: unauthorizeBlock, text })

      customLogger.logEvent({
        event: "alfredAuthorize",
        teamId,
        distinct_id: userId,
        functionName: "useAuthMiddlewareForChatAndMention",
        invoker: LOGGER_INVOKER.IM,
      })

      return
    } catch (e) {
      logger.error("Error Occurred - Catch Block of useAuthMiddlewareForChatAndMention: ", e)
      return
    }
  }
  await next()
}
module.exports = { useAuthMiddlewareForCommandAndShortcut, useAuthMiddlewareForChatAndMention, authMiddlewareExecution }

const { SlackEventMiddlewareArgs, AllMiddlewareArgs } = require("@slack/bolt")
const { installationRepository } = require("../repositories/installation.repository")
const { unauthorizeBlock, unauthorizeModal } = require("../utils/blocks/unauthorizeUserBlocks")
const { customLogger } = require("../services/customLogger.service")

const authMiddlewareExecution = async (teamId, userId, isHome = false) => {
  if (!userId) return false

  customLogger.info("", {
    message: `Checking for installation for teamId ${teamId} and userId: ${userId}`,
  })

  const items = await installationRepository.query({ id: teamId, userId })
  if (!items.length) {
    if (isHome) return false
    else throw new Error(`Error: authMiddlewareExecution Middleware - user ${userId} installation not found`)
  }
  return true
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs}
 */
async function useAuthMiddlewareForCommandAndShortcut({ context, client, next, logger, body, ack, event }) {
  try {
    customLogger.info("", {
      message: `Entered useAuthMiddlewareForCommandAndShortcut middleware`,
    })

    await ack()
    const teamId = context.teamId
    const userId = context.userId || event.message.user
    await authMiddlewareExecution(teamId, userId)
    await next()
  } catch (err) {
    logger.warn(err)
    logger.info("", {
      message: `opening authorize modal`,
    })
    await client.views.open({ trigger_id: body.trigger_id, view: unauthorizeModal })
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs}
 */
async function useAuthMiddlewareForChatAndMention({ context, client, next, logger, event, body }) {
  try {
    customLogger.info("", {
      message: `Entered useAuthMiddlewareForChatAndMention middleware ${JSON.stringify(body)}`,
    })

    const teamId = context.teamId
    const userId = context.userId || event.message.user
    console.log("ye rahi userId: ", userId)
    const isValidUser = await authMiddlewareExecution(teamId, userId)
    if (!isValidUser) return
  } catch (err) {
    logger.warn(err)

    const { userId } = context
    const dm = await client.conversations.open({ users: userId })
    const channel = dm.channel?.id || ""

    logger.info("", {
      message: `Sending authorize ephemeral message`,
    })
    await client.chat.postEphemeral({ user: userId, channel, blocks: unauthorizeBlock, text: unauthorizeBlock[0].text.text })
    return
  }
  await next()
}
module.exports = { useAuthMiddlewareForCommandAndShortcut, useAuthMiddlewareForChatAndMention, authMiddlewareExecution }

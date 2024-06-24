const { SlackEventMiddlewareArgs, AllMiddlewareArgs } = require("@slack/bolt")
const { installationRepository } = require("../repositories/installation.repository")
const { unauthorizeBlock, unauthorizeModal } = require("../utils/blocks/unauthorizeUserBlocks")

const UNAUTHORIZE_USER_MESSAGE = `Sorry--we couldn't process this request because you are not authorize.`

const authMiddlewareExecution = async (context, isHome = false) => {
  const { teamId, userId } = context
  if (!userId) {
    if (isHome) return false
    return
  }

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
async function useAuthMiddlewareForCommandAndShortcut({ context, client, next, logger, body, ack }) {
  try {
    await ack()
    await authMiddlewareExecution(context)
    await next()
  } catch (err) {
    logger.warn(err)
    await client.views.open({ trigger_id: body.trigger_id, view: unauthorizeModal(UNAUTHORIZE_USER_MESSAGE) })
  }
}

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs}
 */
async function useAuthMiddlewareForChatAndMention({ context, client, next, logger }) {
  try {
    await authMiddlewareExecution(context)
  } catch (err) {
    logger.warn(err)

    const { userId } = context
    const dm = await client.conversations.open({ users: userId })
    const channel = dm.channel?.id || ""
    const blocks = unauthorizeBlock(UNAUTHORIZE_USER_MESSAGE)
    await client.chat.postEphemeral({ user: userId, channel, blocks, text: UNAUTHORIZE_USER_MESSAGE })
  }
  await next()
}
module.exports = { useAuthMiddlewareForCommandAndShortcut, useAuthMiddlewareForChatAndMention, authMiddlewareExecution }

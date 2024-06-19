const { SlackEventMiddlewareArgs, AllMiddlewareArgs } = require("@slack/bolt")
const { planService } = require("../services/plan.service")
const { stripeService } = require("../services/stripe.service")
const { quotaExceededBlock } = require("../utils/blocks/quotoExceededBlocks")
const { teamRepository } = require("../repositories/team.repository")

const QUOTA_EXCEEDED_MESSAGE = `Sorry--we couldn't process this request because you've exceeded your subscribed quota.`

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs}
 */
async function useInteractionMiddleware({ payload, context, client, next, logger }) {
  let userId = context.userId
  const teamId = context.teamId

  const messageChanged = payload.subtype && payload.subtype === "message_changed"
  if (messageChanged) {
    userId = payload.message.user
  }

  try {
    const { interactionsLeft } = await planService.decrementPlanCredits(teamId)
    logger.info(`useInteractions Middleware - credits available for this request; ${interactionsLeft}`)
  } catch (err) {
    logger.warn("No interactions available for the request", err.message)

    const team = await teamRepository.get({ id: teamId })
    const stBilling = await stripeService.createBillingSession(team.stripeId)
    const dm = await client.conversations.open({ users: userId })

    const channel = dm.channel?.id || ""
    const blocks = quotaExceededBlock(QUOTA_EXCEEDED_MESSAGE, stBilling.url)
    await client.chat.postEphemeral({ user: userId, channel, blocks, text: QUOTA_EXCEEDED_MESSAGE })
    return
  }

  await next()
}

module.exports = { useInteractionMiddleware }

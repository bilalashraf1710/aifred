const { SlackEventMiddlewareArgs, AllMiddlewareArgs } = require("@slack/bolt")
const { userRepository } = require("../repositories/user.repository")
const { planService } = require("../services/plan.service")
const { stripeService } = require("../services/stripe.service")
const { quotaExceededBlock } = require("../utils/blocks/quotoExceededBlocks")
const { customLogger } = require("../services/customLogger.service")

const QUOTA_EXCEEDED_MESSAGE = `Sorry--we couldn't process this request because you've exceeded your subscribed quota.`

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs}
 */
async function useInteractionMiddleware({ payload, context, client, next }) {
  let userId = context.userId
  const messageChanged = payload.subtype && payload.subtype === "message_changed"
  if (messageChanged) {
    userId = payload.message.user
  }

  try {
    await planService.decrementPlanCredits(userId)
    //     const { interactionsLeft } = await planService.decrementPlanCredits(userId)

    customLogger.info("", {
      message: `useInteractions Middleware - credits available for this request; ${interactionsLeft}`,
      section: "check for credits",
      userId: installation.user.id,
    })
  } catch (e) {
    customLogger.warn("No interactions available for the request", e)

    const user = await userRepository.get({ id: userId })

    const stBilling = await stripeService.createBillingSession(user.stripeId)
    const dm = await client.conversations.open({ users: userId })

    const channel = dm.channel?.id || ""
    const blocks = quotaExceededBlock(QUOTA_EXCEEDED_MESSAGE, stBilling.url)
    await client.chat.postEphemeral({ user: userId, channel, blocks, text: QUOTA_EXCEEDED_MESSAGE })

    return
  }

  await next()
}

module.exports = { useInteractionMiddleware }

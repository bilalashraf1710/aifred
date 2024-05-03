const { SlackEventMiddlewareArgs, AllMiddlewareArgs } = require("@slack/bolt")
const { planService } = require("../services/plan.service")

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs}
 */
async function useInteractionMiddleware({ payload, context, next, logger }) {
  let userId = context.userId

  const messageChanged = payload.subtype && payload.subtype === "message_changed"
  if (messageChanged) {
    userId = payload.message.user
  }

  try {
    const plan = await planService.decrementPlanCredits(userId)
    logger.info(`useInteractions Middleware - credits available for this request; ${plan}`)
  } catch (err) {
    logger.warn("No interactions available for the request", err.message)
    return
  }

  await next()
}

module.exports = { useInteractionMiddleware }

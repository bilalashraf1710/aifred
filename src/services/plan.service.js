const { Plan } = require("../models/plan.model")
const { planRepository } = require("../repositories/plan.repository")
const { stripeService } = require("./stripe.service")

class PlanService {
  /**
   * @param {string} stripeId
   * @param {string} slackId
   * @param {number | undefined} trialPeriod
   * @returns {Promise<Plan>}
   */
  async createTrialPlan(stripeId, slackId, trialPeriod) {
    const product = await stripeService.getProduct(process.env.STRIPE_STARTER_PLAN)
    const subscription = await stripeService.createSubscription(stripeId, trialPeriod)

    await planRepository.put({
      subscriptionId: subscription.id,
      userId: slackId,
      name: product.name?.toUpperCase(),
      startDate: subscription.current_period_start * 1000,
      endDate: subscription.current_period_end * 1000,
      status: subscription.status?.toUpperCase(),
      interactions: product.metadata.credits,
      interactionsLeft: product.metadata.credits,
    })
    return subscription
  }
}

module.exports = { planService: new PlanService() }

const { Plan } = require("../models/plan.model")
const { planRepository } = require("../repositories/plan.repository")
const { stripeService } = require("./stripe.service")

const STRIPE_AIFRED_STARTER_PLAN = "prod_PwnInWPlqaW1f3"

class PlanService {
  /**
   * @param {string} stripeId
   * @param {string} slackId
   * @param {number | undefined} trialPeriod
   * @returns {Promise<Plan>}
   */
  async createTrialPlan(stripeId, slackId, trialPeriod) {
    // const existingPlans = await planRepository.query({ userId: slackId })

    // if (existingPlans.Count > 0) {
    //   console.log(`createTrialPlan - Customer with slackId ${slackId} has plans`)
    //   throw new Error("Plans Subscribed for User")
    // }

    const product = await stripeService.getProduct(STRIPE_AIFRED_STARTER_PLAN)
    const subscription = await stripeService.createSubscription(stripeId, trialPeriod)

    await planRepository.put({
      subscriptionId: subscription.id,
      userId: slackId,
      startDate: subscription.current_period_start,
      endDate: subscription.current_period_end,
      status: subscription.status === "trialing" ? "TRIAL" : "INACTIVE",
      interactions: product.metadata.interactions,
      interactionsLeft: product.metadata.interactions,
    })
    return subscription
  }
}

module.exports = { planService: new PlanService() }

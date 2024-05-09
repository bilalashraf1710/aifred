const { Plan } = require("../models/plan.model")
const { planRepository } = require("../repositories/plan.repository")
const { stripeService } = require("./stripe.service")

class PlanService {
  /**
   * @param {string} stripeId
   * @param {string} slackId
   * @param {number | undefined} trialPeriodDays
   * @returns {Promise<Plan>}
   */
  async createTrialPlan(stripeId, slackId, trialPeriodDays) {
    const product = await stripeService.getProduct(process.env.STRIPE_STARTER_PLAN)

    const priceId = product.default_price
    const options = { trialPeriodDays, metadata: { slackId } }
    const subscription = await stripeService.createStarterSubscription(stripeId, priceId, options)

    const interactions = parseInt(product.metadata.credits)
    await planRepository.put({
      subscriptionId: subscription.id,
      userId: slackId,
      name: product.name?.toUpperCase(),
      startDate: new Date(subscription.current_period_start * 1000).toISOString(),
      endDate: new Date(subscription.current_period_end * 1000).toISOString(),
      status: subscription.status?.toUpperCase(),
      interactions,
      interactionsLeft: interactions,
    })
    return subscription
  }

  /**
   * @param {object} event
   * @returns {Promise<void>}
   */
  async updatePlanFromStripe(event) {
    const subscriptionId = event.id
    const userId = event.metadata.slackId

    if (!userId) {
      console.log("X No Metadata with SlackId available")
      throw new Error("X No Metadata with SlackId available")
    }

    const isCancelled = event.cancel_at_period_end

    let item = {}
    if (!!isCancelled) {
      item = { status: "inactive" }
    } else {
      const product = await stripeService.getProduct(event.plan?.product)

      const interactions = parseInt(product.metadata.credits)
      item = {
        subscriptionId,
        name: product.name,
        interactions,
        interactionsLeft: interactions,
        startDate: new Date(event.current_period_start * 1000).toISOString(),
        endDate: new Date(event.current_period_end * 1000).toISOString(),
        status: event.status,
      }
    }

    await planRepository.update({ userId }, item)
  }

  /**
   * @param {object} event
   * @returns {Promise<void>}
   */
  async cancelPlanFromStripe(event) {
    const subscriptionId = event.id
    const userId = event.metadata.slackId

    if (!userId) {
      console.log("X No Metadata with SlackId available")
      throw new Error("X No Metadata with SlackId available")
    }

    const item = { status: "inactive" }
    await planRepository.update({ userId, subscriptionId }, item)
  }

  /**
   * @param {string} userId
   */
  async decrementPlanCredits(userId) {
    return await planRepository.decrementCredits({ userId })
  }
}

module.exports = { planService: new PlanService() }

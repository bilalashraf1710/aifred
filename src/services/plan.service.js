const { Plan } = require("../models/plan.model")
const { planRepository } = require("../repositories/plan.repository")
const { getDateFromSeconds } = require("../utils/utils")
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
      userId: slackId, // TODO teamId
      name: product.name?.toUpperCase(),
      startDate: getDateFromSeconds(subscription.current_period_start).toISOString(),
      endDate: getDateFromSeconds(subscription.current_period_end).toISOString(),
      status: subscription.status?.toUpperCase(),
      interactions,
      interactionsLeft: interactions,
    })
    return subscription
  }

  // /**
  //  * @param {object} event
  //  * @returns {Promise<void>}
  //  */
  // async updatePlanFromStripe(event) {
  //   const subscriptionId = event.id
  //   const userId = event.metadata.slackId

  //   if (!userId) {
  //     console.log("X No Metadata with SlackId available")
  //     throw new Error("X No Metadata with SlackId available")
  //   }

  //   const isCancelled = event.cancel_at_period_end

  //   let item = {}
  //   if (!!isCancelled) {
  //     item = { status: "inactive" }
  //   } else {
  //     const product = await stripeService.getProduct(event.plan?.product)

  //     const interactions = parseInt(product.metadata.credits)
  //     item = {
  //       subscriptionId,
  //       name: product.name,
  //       interactions,
  //       interactionsLeft: interactions,
  //       startDate: getDateFromSeconds(event.current_period_start).toISOString(),
  //       endDate: getDateFromSeconds(event.current_period_end).toISOString(),
  //       status: event.status,
  //     }
  //   }

  //   await planRepository.update({ userId }, item)
  // }

  /**
   * @param {object} event
   * @returns {Promise<void>}
   */
  async cancelPlanFromStripe(event) {
    try {
      const teamId = event.metadata?.slackId || event.subscription_details?.metadata.user //TODO teamId
      if (!teamId) {
        throw new Error("No userId in metadata")
      }

      await planRepository.update({ userId: teamId }, { status: "inactive" })
    } catch (error) {
      console.error(`❌ [PlanService] cancelPlanFromStripe - Error: `, error)
      throw error
    }
  }

  /**
   * @param {object} event
   * @returns {Promise<void>}
   */
  async invoicePaymentSucceededFromStripe(event) {
    try {
      const subscriptionId = event.subscription
      const subscription = await stripeService.getSubscription(subscriptionId)

      const teamId = subscription.metadata.slackId
      if (!teamId) {
        throw new Error("No userId in metadata")
      }

      const plan = await planRepository.get({ userId: teamId })

      const usedInteractions = plan.interactions - plan.interactionsLeft
      const isBillingPeriodEnd = new Date() > new Date(plan.endDate)

      const productId = subscription.plan.product
      const product = await stripeService.getProduct(productId)

      const interactions = Number.parseInt(product.metadata.credits)
      const interactionsLeft = isBillingPeriodEnd ? interactions : interactions - usedInteractions

      const item = {
        subscriptionId,
        interactions,
        interactionsLeft: interactionsLeft > 0 ? interactionsLeft : 0,
        name: product.name?.toUpperCase(),
        startDate: getDateFromSeconds(subscription.current_period_start).toISOString(),
        endDate: getDateFromSeconds(subscription.current_period_end).toISOString(),
        status: "active",
      }

      await planRepository.update({ userId: teamId }, item)
    } catch (error) {
      console.error(`❌ [PlanService] invoicePaymentSucceededFromStripe - Error: `, error)
      throw error
    }
  }

  /**
   * @param {string} userId
   */
  async decrementPlanCredits(teamId) {
    return await planRepository.decrementCredits({ userId: teamId }) //TODO teamId
  }
}

module.exports = { planService: new PlanService() }

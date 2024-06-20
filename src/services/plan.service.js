const { Plan } = require("../models/plan.model")
const { planRepository } = require("../repositories/plan.repository")
const { getDateFromSeconds } = require("../utils/utils")
const { customLogger } = require("./customLogger.service")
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
      startDate: getDateFromSeconds(subscription.current_period_start).toISOString(),
      endDate: getDateFromSeconds(subscription.current_period_end).toISOString(),
      status: subscription.status?.toUpperCase(),
      interactions,
      interactionsLeft: interactions,
    })

    customLogger.info("", {
      message: `Trial plan created and data saved in db for userId: ${slackId}`,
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
        startDate: getDateFromSeconds(event.current_period_start).toISOString(),
        endDate: getDateFromSeconds(event.current_period_end).toISOString(),
        status: event.status,
      }
    }

    await planRepository.update({ userId }, item)

    customLogger.info("", {
      message: `plan updated and data saved in db for userId: ${userId}`,
    })
  }

  /**
   * @param {object} event
   * @returns {Promise<void>}
   */
  async cancelPlanFromStripe(event) {
    try {
      const userId = event.metadata?.slackId || event.subscription_details?.metadata.user
      if (!userId) {
        throw new Error("No userId in metadata")
      }

      await planRepository.update({ userId }, { status: "inactive" })
      customLogger.info("", {
        message: `plan canceled and data saved in db for userId: ${userId}`,
      })
    } catch (error) {
      customLogger.warn(`❌ [PlanService] cancelPlanFromStripe - Error: `, error)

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

      const userId = subscription.metadata.slackId
      if (!userId) {
        throw new Error("No userId in metadata")
      }

      const plan = await planRepository.get({ userId })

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

      await planRepository.update({ userId }, item)
      customLogger.info("", {
        message: `payment succeeded and data saved in db for userId:  ${userId}`,
      })
    } catch (error) {
      customLogger.warn(`❌ [PlanService] invoicePaymentSucceededFromStripe - Error: `, error)
      throw error
    }
  }

  /**
   * @param {string} userId
   */
  async decrementPlanCredits(userId) {
    customLogger.info("", {
      message: `decrementing the credits for userId: ${userId}`,
    })
    return await planRepository.decrementCredits({ userId })
  }
}

module.exports = { planService: new PlanService() }

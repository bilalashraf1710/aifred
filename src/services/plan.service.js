const { Plan } = require("../models/plan.model")
const { planRepository } = require("../repositories/plan.repository")
const { teamRepository } = require("../repositories/team.repository")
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
      userId: slackId, // TODO teamId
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

  //     await planRepository.update({ userId }, item)

  //     customLogger.info("", {
  //       message: `plan updated and data saved in db for userId: ${userId}`,
  //     })
  //   }

  /**
   * @param {object} event
   * @returns {Promise<void>}
   */
  async cancelPlanFromStripe(event) {
    try {
      const customerId = subscription.customer
      // const customerId = "cus_QKkQzOJuz4Btmm"
      const teams = await teamRepository.query({ stripeId: customerId }, "stripeId-index")
      const teamId = teams.length > 0 ? teams[0].id : null
      if (!teamId) {
        customLogger.warn(
          "❌ [Stripe Webhook] - Warning: \n",
          `❌ [PlanService] cancelPlanFromStripe - Warning: \n`,
          "No userId in metadata"
        )
        return false
      }

      await planRepository.update({ userId: teamId }, { status: "inactive" })
      customLogger.info("", {
        message: `plan canceled and data saved in db for teamId: ${teamId}`,
      })
      return true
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
      const customerId = subscription.customer
      // const customerId = "cus_QKkQzOJ uz4Btmm"
      const teams = await teamRepository.query({ stripeId: customerId }, "stripeId-index")
      const teamId = teams.length > 0 ? teams[0].id : null

      if (!teamId) {
        customLogger.warn(
          "❌ [Stripe Webhook] - Warning: \n",
          `❌ [PlanService] invoicePaymentSucceededFromStripe - Warning: \n`,
          "No teamId in metadata"
        )
        return false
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
      customLogger.info("", {
        message: `payment succeeded and data saved in db for teamId:  ${teamId}`,
      })

      return true
    } catch (error) {
      customLogger.error(`❌ [PlanService] invoicePaymentSucceededFromStripe - Error: `, error)
      throw error
    }
  }

  /**
   * @param {string} teamId
   */

  async decrementPlanCredits(teamId) {
    customLogger.info("", {
      message: `decrementing the credits for teamId: ${teamId}`,
    })
    return await planRepository.decrementCredits({ userId: teamId })
  }
}

module.exports = { planService: new PlanService() }

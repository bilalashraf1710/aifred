const stripe = require("stripe")(process.env.STRIPE_API_KEY, { apiVersion: "2023-10-16" })

const STRIPE_STARTER_PLAN_PRICE = "price_1P87y7HhmESxggs6ILVZmNus"

class StripeService {
  /**
   * @description create a new user in stripe
   * @param {string} name
   * @param {string} email
   * @returns {Promise<any>}
   */
  async createCustomer(name, email) {
    return await stripe.customers.create({ name, email })
  }

  /**
   * @param {string} stripeCustomerId
   * @param {number | undefined} trialPeriodDays
   * @returns {Promise<any>}
   */
  async createSubscription(stripeCustomerId, trialPeriodDays) {
    return await stripe.subscriptions.create({
      customer: stripeCustomerId,
      items: [{ price: STRIPE_STARTER_PLAN_PRICE, quantity: 1 }],
      trial_period_days: trialPeriodDays,
      // off_session: true,
    })
  }

  /**
   * @param {string} productId
   * @returns {Promise<any>}
   */
  getProduct(productId) {
    return stripe.products.retrieve(productId)
  }

  /**
   * @param {string} linkId
   * @returns {Promise<any>}
   */
  listPaymentLinkItems(linkId) {
    return stripe.paymentLinks.listLineItems(linkId)
  }

  /**
   * @param {string} userId
   * @param {string} interactions
   * @param {object} product
   * @returns {Promise<any>}
   */
  // createCheckoutSession(userId, interactions, product) {
  //   const { currency, id, amount_total, quantity } = product
  //   return stripe.checkout.sessions.create({
  //     payment_method_types: ["card"],
  //     line_items: [
  //       {
  //         price_data: { product: id, currency, unit_amount: amount_total /* Amount in cents */ },
  //         quantity,
  //       },
  //     ],
  //     mode: "payment",
  //     success_url: "https://google.com/",
  //     metadata: { user: userId, interactions },
  //   })
  // }

  /**
   *
   * @param {string} id
   * @returns {Promise<any>}
   */
  async createBillingSession(id) {
    return stripe.billingPortal.sessions.create({
      customer: id,
      return_url: "https://google.com/",
    })
  }

  /**
   *
   * @param {object} body
   * @param {string} signature
   * @returns {string}
   */
  getWebhookEvent(body, signature) {
    const endpointSecret = process.env.STRIPE_ENDPOINT_SECRET
    return stripe.webhooks.constructEvent(body, signature, endpointSecret)
  }
}

module.exports = { stripeService: new StripeService() }

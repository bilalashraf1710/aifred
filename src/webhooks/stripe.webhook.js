const { stripeService } = require("../services/stripe.service")
const { Request, Response } = require("express")
const { planService } = require("../services/plan.service")
const { customLogger } = require("../services/customLogger.service")
// const { LOGGER_INVOKER, LOGGER_ACTION } = require("../utils/enums/customLogger.enum")

/**
 *
 * @param {Request} req
 * @param {Response} res
 * @returns
 */
async function stripeWebhookHandler(req, res) {
  customLogger.info("", {
    message: `stripe webhook triggered`,
  })

  const sig = req.headers["stripe-signature"]
  const body = JSON.parse(req.body.toString())

  // req ->
  let event
  try {
    event = stripeService.getWebhookEvent(JSON.stringify(body), sig)
  } catch (error) {
    customLogger.warn(`Webhook Warning: `, error)

    // res.status(400).send(`Webhook Error: ${error.message}`)
  }

  event = body.data.object
  const type = body.type

  customLogger.info("", {
    message: `This is the event in stripe webhook: ${JSON.stringify(event)}.\n This is the type: ${type}`,
  })
  let isDone = false
  try {
    switch (type) {
      case "invoice.payment_failed":
      case "customer.subscription.deleted":
        isDone = await planService.cancelPlanFromStripe(event)
        break
      case "invoice.payment_succeeded":
        isDone = await planService.invoicePaymentSucceededFromStripe(event)
        break
      default:
        customLogger.warn("❌ [Stripe Webhook] - Warning: \n", `Unhandled event type ${type}`)
    }

    customLogger.info("", {
      message: `Stripe webhook event ${isDone ? "handled successfully" : "handling UNSUCCESSFUL"}`,
    })
  } catch (error) {
    customLogger.error("❌ [Stripe Webhook] - Error", error)
  }

  customLogger.info("", {
    message: `Now exiting from stripe webhook`,
  })

  return res.send()
}

module.exports = { stripeWebhookHandler }

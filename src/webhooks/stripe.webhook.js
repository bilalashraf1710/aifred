const { stripeService } = require("../services/stripe.service")
const { Request, Response } = require("express")
const { planService } = require("../services/plan.service")

/**
 *
 * @param {Request} req
 * @param {Response} res
 * @returns
 */
async function stripeWebhookHandler(req, res) {
  const sig = req.headers["stripe-signature"]
  const body = JSON.parse(req.body.toString())

  // req ->
  let event
  try {
    event = stripeService.getWebhookEvent(JSON.stringify(body), sig)
  } catch (error) {
    console.log(`Webhook Error: ${error.message}`)
    // res.status(400).send(`Webhook Error: ${error.message}`)
  }

  event = body.data.object
  const type = body.type

  console.log(type, event)

  try {
    switch (type) {
      case "invoice.payment_failed":
      case "customer.subscription.deleted":
        await planService.cancelPlanFromStripe(event)
        break
      case "invoice.payment_succeeded":
        await planService.invoicePaymentSucceededFromStripe(event)
        break
      default:
        throw new Error(`Unhandled event type ${type}`)
    }
  } catch (error) {
    console.log("❌ [Stripe Webhook] - Error", error)
  }

  return res.send()
}

module.exports = { stripeWebhookHandler }

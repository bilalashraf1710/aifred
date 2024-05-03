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
      case "customer.subscription.updated":
        await planService.updatePlanFromStripe(event)
        break
      case "customer.subscription.deleted":
        await planService.cancelPlanFromStripe(event)
        break
      case "invoice.paid":
        break
      default:
        throw new Error(`Unhandled event type ${event.type}`)
    }
  } catch (error) {
    console.error("stripe webhook - Error", error)
  }

  return res.send()
}

module.exports = { stripeWebhookHandler }

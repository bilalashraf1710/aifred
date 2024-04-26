const { stripeService } = require("../services/stripe.service")
const { planRepository } = require("../repositories/plan.repository")

async function stripeWebhookHandler(request, response) {
  console.log("STRIPE WEBHOOK HANDLER", request)
  const signature = request.headers["stripe-signature"]

  let event
  try {
    event = stripeService.getWebhookEvent(request.body, signature)
  } catch (error) {
    console.log(`Webhook Error: ${error.message}`)
    return response.status(400).send(`Webhook Error: ${error.message}`)
  }

  console.log(event.data?.object)
  const subscriptionId = event.data?.object.id
  const plans = await planRepository.query({ subscriptionId })

  console.log("plan", plans[0])
  // Handle the event
  try {
    switch (event.type) {
      case "customer.subscription.updated":
        console.log(event)
        break
      case "customer.subscription.deleted":
        console.log(event)
        break
      default:
        throw new Error(`Unhandled event type ${event.type}`)
    }
  } catch (error) {
    console.error("stripe webhook - Error", error)
  }

  // Return a 200 response to acknowledge receipt of the event
  return response.send()
}

module.exports = { stripeWebhookHandler }

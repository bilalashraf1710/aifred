const { stripeService } = require("../services/stripe.service")
const { planRepository } = require("../repositories/plan.repository")

async function stripeWebhookHandler(request, response) {
  console.log("STRIPE WEBHOOK HANDLER")
  const signature = request.headers["stripe-signature"]

  let event
  try {
    event = stripeService.getWebhookEvent(request.body, signature)
  } catch (error) {
    console.error(`Webhook Error: ${error.message}`)
    return response.status(400).send(`Webhook Error: ${error.message}`)
  }

  console.log(event.data?.object)
  const { metadata, customer_details, id } = event.data?.object || {}
  // Handle the event
  try {
    switch (event.type) {
      case "checkout.session.completed":
        const plan = { userId: metadata.user, id, email: customer_details.email, interactions: metadata.interactions }
        await planRepository.put(plan)
        // Then define and call a function to handle the event checkout.session.completed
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

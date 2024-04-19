const { App, ExpressReceiver, LogLevel, subtype } = require("@slack/bolt")
const { DynamoDBInstallationStore } = require("./src/middleware/installationStore")
const { FileInstallationStore } = require("@slack/oauth")
const { respond } = require("@slack/bolt")
const express = require("express")
const stripe = require("stripe")(
  "sk_test_51OcgNgHhmESxggs61PoqFwiOmOjsQhiD46ARYXudVqf3EhE33nEDDI4at6qFhow4wAQnWbU2iZA55yxbFse2OywR00PnRyuWqy"
)

const { askAIfredCommand, askAIfredShortcut, askAIfredView, askAIfredViewOption } = require("./src/controllers/ask.controller")
const {
  chatWithAIfred,
  chatWithAIfredModify,
  chatWithAIfredDelete,
  chatWithAIfredShortcut,
  chatWithAIfredView,
} = require("./src/controllers/chat.controller")

const { homeView } = require("./src/utils/blocks/homeBlocks")
const { dynamoDB } = require("./src/services/dynamo.service")
const isOffline = process.env.IS_OFFLINE === "true"

const receiver = new ExpressReceiver({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  clientId: process.env.SLACK_CLIENT_ID,
  clientSecret: process.env.SLACK_CLIENT_SECRET,
  stateSecret: process.env.SLACK_STATE_SECRET,
  scopes: ["app_mentions:read", "channels:history", "chat:write", "commands", "groups:history", "im:history", "im:write", "mpim:history"],
  installerOptions: { userScopes: ["chat:write"] },
  installationStore: isOffline ? new FileInstallationStore() : new DynamoDBInstallationStore(),
  processBeforeResponse: true, // Required to avoid latency issues with AWS Lambda
})

const app = new App({
  receiver,
  logLevel: LogLevel[process.env.LOG_LEVEL] || LogLevel.WARN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
})
receiver.router.get("/health-check", (req, res) => {
  res.status(200).send("Health check information displayed here!")
})

const endpointSecret = "whsec_be02d9f128518f4238dcc6a30325bf6c76e61c7bb4c6f80f18a38b522b1387b1"
receiver.router.post("/webhook", express.raw({ type: "application/json" }), async (request, response) => {
  console.log("Hello")
  const sig = request.headers["stripe-signature"]

  let event

  try {
    event = stripe.webhooks.constructEvent(request.body, sig, endpointSecret)
  } catch (err) {
    response.status(400).send(`Webhook Error: ${err.message}`)
    return
  }
  console.log("bye")

  // Handle the event
  switch (event.type) {
    case "checkout.session.completed":
      const sessionData = event.data.object
      const { metadata, customer_details, id } = sessionData
      await dynamoDB.putItem(process.env.DYNAMO_PAYMENT_TABLE, {
        userId: metadata.user,
        id,
        email: customer_details.email,
        interactions: metadata.interactions,
      })
      console.log(sessionData)
      // Then define and call a function to handle the event checkout.session.completed
      break
    // ... handle other event types
    default:
      console.log(`Unhandled event type ${event.type}`)
  }

  // Return a 200 response to acknowledge receipt of the event
  response.send()
})

// chat
app.message("", chatWithAIfred)
app.event("app_mention", chatWithAIfred)

app.shortcut("action_aifred_chat", chatWithAIfredShortcut)
app.view(/chat_with_aifred_modal/, chatWithAIfredView)

app.message(subtype("message_changed"), chatWithAIfredModify)
app.message(subtype("message_deleted"), chatWithAIfredDelete)

// ask
app.command(/\/aifred-ask*/, askAIfredCommand)
app.shortcut("action_aifred_ask", askAIfredShortcut)
app.view(/aifred_ask_modal*/, askAIfredView)
app.action(/aifred_ask_option*/, askAIfredViewOption)

app.action("app_home_approve", async ({ ack, logger, body, client, respond, event, action }) => {
  await ack()
  const product = await stripe.products.retrieve("prod_PwnInWPlqaW1f3")
  console.log("ye rha product: ", product)
  const line_items = await stripe.paymentLinks.listLineItems("plink_1P6tkJHhmESxggs6yIm4SFzM")
  const product_info = line_items.data[0]
  console.log("body.user.id,", product_info)
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    //     line_items: line_items.data,
    line_items: [
      {
        price_data: {
          currency: product_info.currency,
          product: product.id,
          unit_amount: product_info.amount_total, // Amount in cents
        },
        quantity: product_info.quantity,
      },
    ],
    mode: "payment",
    success_url: "https://google.com/",
    //     cancel_url: "https://yourwebsite.com/cancel",
    //     customer_email: "userEmail@facebook.com", // Pre-fill user's email
    metadata: { user: body.user.id, interactions: product.metadata.interactions }, // Include additional data as metadata
  })

  //   const stripeUrl = "https://buy.stripe.com/test_dR617W0sn7wXc8w5kk"
  const stripeUrl = session.url

  // Redirect the client to google.com
  try {
    await client.views.open({
      trigger_id: body.trigger_id,
      view: {
        type: "modal",
        title: {
          type: "plain_text",
          text: "Redirecting...",
        },
        blocks: [
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `You are being redirected to Stripe. \nClick [here](${stripeUrl}) to proceed.`,
            },
          },
        ],
      },
    })
  } catch (error) {
    logger.error("Error opening view:", error)
  }
})
app.event("app_home_opened", async ({ client, context, logger, event, body }) => {
  window.open("https://www.google.com", "_blank")

  //   await client.views.publish({ user_id: event.user, view: homeView })
  //   const dm = await client.conversations.open({ users: context.userId })
  //   await client.chat.postEphemeral({ channel: dm.channel?.id, user: context.userId, text: "Hello, you opened the Home tab just recently." })
})

module.exports = app

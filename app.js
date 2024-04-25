const { App, ExpressReceiver, LogLevel, subtype } = require("@slack/bolt")
const { DynamoDBInstallationStore } = require("./src/middleware/installationStore")
const { FileInstallationStore } = require("@slack/oauth")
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

const { dynamoDB } = require("./src/services/dynamo.service")

const {
  deleteCustomInstruction,
  deleteCustomAction,
  handleEditOrDeleteInstruction,
  handleEditOrDeleteAction,
  handleAddInstructionOrAction,
  saveInstruction,
  saveAction,
  updateInstruction,
  updateAction,
  handleHomeOpen,
  ACTION_UPDATE,
  INSTRUCTION_UPDATE,
} = require("./src/controllers/home.controller")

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
  const sig = request.headers["stripe-signature"]

  let event

  try {
    event = stripe.webhooks.constructEvent(request.body, sig, endpointSecret)
  } catch (err) {
    response.status(400).send(`Webhook Error: ${err.message}`)
    return
  }

  // Handle the event
  switch (event.type) {
    //TODO: change the case for subscription
    case "checkout.session.completed":
      const sessionData = event.data.object
      const { metadata, customer_details, id } = sessionData
      await dynamoDB.putItem(process.env.DYNAMO_PAYMENT_TABLE, {
        userId: metadata.user,
        id,
        email: customer_details.email,
        // TODO: store customer id as well
        interactions: metadata.interactions,
        interactionsLeft: metadata.interactions,
      })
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
app.view(/aifred_ask_modal*/, askAIfredView)
app.command(/\/aifred-ask*/, askAIfredCommand)
app.shortcut("action_aifred_ask", askAIfredShortcut)
app.action(/aifred_ask_option*/, askAIfredViewOption)

// Home Tab Actions
app.action(/^home_edit_or_delete_action_/, handleEditOrDeleteAction)
app.action("home_add_action_or_instruction", handleAddInstructionOrAction)
app.action(/^home_edit_or_delete_instruction_/, handleEditOrDeleteInstruction)

// Home Tab Actions - Views
app.view("home_action_save", saveAction)
app.event("app_home_opened", handleHomeOpen)
app.view("home_instruction_save", saveInstruction)
app.view(/^home_delete_action_/, deleteCustomAction)
app.view(new RegExp(`^${ACTION_UPDATE}`), updateAction)
app.view(/^home_delete_instruction_/, deleteCustomInstruction)
app.view(new RegExp(`^${INSTRUCTION_UPDATE}`), updateInstruction)

module.exports = app

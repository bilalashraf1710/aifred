const { App, ExpressReceiver, LogLevel, subtype } = require("@slack/bolt")
const { DynamoDBInstallationStore } = require("./src/middleware/installationStore")
const { FileInstallationStore } = require("@slack/oauth")

const { askAIfredCommand, askAIfredShortcut, askAIfredView } = require("./src/controllers/ask")
const {
  chatWithAIfred,
  chatWithAIfredModify,
  chatWithAIfredDelete,
  chatWithAIfredShortcut,
  chatWithAIfredView,
} = require("./src/controllers/chat")

const isOffline = process.env.IS_OFFLINE === "true"

const receiver = new ExpressReceiver({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  clientId: process.env.SLACK_CLIENT_ID,
  clientSecret: process.env.SLACK_CLIENT_SECRET,
  stateSecret: process.env.SLACK_STATE_SECRET,
  scopes: ["channels:history", "im:history", "chat:write", "im:write", "commands"],
  installerOptions: { userScopes: ["chat:write", "im:write"] },
  installationStore: isOffline ? new FileInstallationStore() : new DynamoDBInstallationStore(),
})

const app = new App({
  receiver,
  logLevel: LogLevel[process.env.LOG_LEVEL] || LogLevel.WARN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  processBeforeResponse: true, // Required to avoid latency issues with AWS Lambda
})

// chat
app.message("", chatWithAIfred)
app.event("app_mention", chatWithAIfred)

app.shortcut("chat_with_aifred", chatWithAIfredShortcut)
app.view(/chat_with_aifred_modal/, chatWithAIfredView)

app.message(subtype("message_changed"), chatWithAIfredModify)
app.message(subtype("message_deleted"), chatWithAIfredDelete)

// ask
app.command("/aifred_ask", askAIfredCommand)
app.shortcut("aifred_ask", askAIfredShortcut)
app.view("aifred_ask_modal", askAIfredView)

module.exports = app

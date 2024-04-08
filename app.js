const { App, ExpressReceiver, LogLevel, subtype } = require("@slack/bolt")
const { DynamoDBInstallationStore } = require("./src/middleware/installationStore")
const { FileInstallationStore } = require("@slack/oauth")

const { askAIfredCommand, askAIfredShortcut, askAIfredView, askAIfredViewOption } = require("./src/controllers/ask.controller")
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
  scopes: ["app_mentions:read", "channels:history", "chat:write", "commands", "groups:history", "im:history", "im:write", "mpim:history"],
  installerOptions: { userScopes: ["chat:write"] },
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

app.shortcut("action_aifred_chat", chatWithAIfredShortcut)
app.view(/chat_with_aifred_modal/, chatWithAIfredView)

app.message(subtype("message_changed"), chatWithAIfredModify)
app.message(subtype("message_deleted"), chatWithAIfredDelete)

app.command(/\/aifred-ask*/, askAIfredCommand)
app.shortcut(/action_aifred_ask*/, askAIfredShortcut)
app.view(/aifred_ask_modal*/, askAIfredView)
app.action(/aifred_ask_option*/, askAIfredViewOption)
;(async () => {
  // const command = /^win/.test(process.platform) ? "npx.cmd" : "npx"
  // const serverless_offline_process = spawn(command, ["serverless", "offline"])
  // serverless_offline_process.stdout.pipe(process.stdout)
  app.start(process.env.PORT || 3000)
  console.log("⚡️ Bolt app is running!")
})()

module.exports = app

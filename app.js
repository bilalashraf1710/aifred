const { App, ExpressReceiver, LogLevel } = require("@slack/bolt")
const { DynamoDBInstallationStore } = require("./src/middleware/installationStore")
const { FileInstallationStore } = require("@slack/oauth")

const { askAIfredCommand, askAIfredShortcut, askAIfredView, askAIfredViewOption } = require("./src/controllers/ask.controller")

const isOffline = process.env.IS_OFFLINE === "true"

const receiver = new ExpressReceiver({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  clientId: process.env.SLACK_CLIENT_ID,
  clientSecret: process.env.SLACK_CLIENT_SECRET,
  stateSecret: process.env.SLACK_STATE_SECRET,
  scopes: ["channels:history", "im:history", "im:write", "chat:write", "commands"],
  installerOptions: { userScopes: ["chat:write"] },
  installationStore: isOffline ? new FileInstallationStore() : new DynamoDBInstallationStore(),
})

const app = new App({
  receiver,
  logLevel: LogLevel[process.env.LOG_LEVEL] || LogLevel.WARN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  processBeforeResponse: true, // Required to avoid latency issues with AWS Lambda
})

// ask
app.command(/\/aifred-ask*/, askAIfredCommand)
app.shortcut(/action_aifred_ask*/, askAIfredShortcut)
app.view(/aifred_ask_modal*/, askAIfredView)
app.action(/aifred_ask_option*/, askAIfredViewOption)

module.exports = app

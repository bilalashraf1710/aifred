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
} = require("./src/controllers/chat.controller")
const { WebClient } = require("@slack/web-api") // comes bundled with @slack/bolt
const { dynamoDB } = require("./src/services/dynamo.service")
const { onboardingBlock } = require("./src/utils/blocks/onboardBlocks")

const isOffline = process.env.IS_OFFLINE === "true"

const receiver = new ExpressReceiver({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  clientId: process.env.SLACK_CLIENT_ID,
  clientSecret: process.env.SLACK_CLIENT_SECRET,
  stateSecret: process.env.SLACK_STATE_SECRET,
  scopes: ["app_mentions:read", "channels:history", "chat:write", "commands", "groups:history", "im:history", "im:write", "mpim:history"],
  installerOptions: {
    userScopes: ["chat:write"],
    callbackOptions: {
      success: async (installation, installOptions, req, res) => {
        try {
          const client = new WebClient(installation.bot.token)
          await client.chat.postMessage({
            token: installation.bot.token,
            channel: installation.user.id,
            blocks: onboardingBlock,
          })
          res.send("successful")
        } catch (e) {
          console.log("ERROR OCCURRED in Success Callback: ", e)
        }
      },
    },
  },
  installationStore: isOffline ? new FileInstallationStore() : new DynamoDBInstallationStore(),
  processBeforeResponse: true, // Required to avoid latency issues with AWS Lambda
})

const app = new App({
  receiver,
  logLevel: LogLevel[process.env.LOG_LEVEL] || LogLevel.WARN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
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

module.exports = app

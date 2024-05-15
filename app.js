const { App, ExpressReceiver, LogLevel, subtype, AllMiddlewareArgs } = require("@slack/bolt")
const { FileInstallationStore } = require("@slack/oauth")
const { DynamoDBInstallationStore } = require("./src/middleware/installationStore")
const installer = require("./src/middleware/installerCallback")
const { expressApp } = require("./src/customRouter")
const { useInteractionMiddleware } = require("./src/middleware/interaction.middleware")
const { messageMiddlewares, noUpdateMessage, noDeleteMessagesByBot } = require("./src/middleware/message.middleware")
const ask = require("./src/controllers/ask.controller")
const chat = require("./src/controllers/chat.controller")
const home = require("./src/controllers/home.controller")
const {
  askAlfredAnythingCommand,
  askAlfredAnythingShortcut,
  askAlfredAnythingView,
  translationResultView,
  askAifredAnythingFeedbackActionDispatch,
  channelSelectSubmission,
} = require("./src/controllers/askAnything.controller")
const { translateFreeTextAction, translateFreeTextView, selectLanguageView } = require("./src/controllers/translation.controller")
const elaborate = require("./src/controllers/elaborate.controller")
const { askFlowSubmission, chatActionAskDispatch } = require("./src/controllers/ask.askAnything.controller")

const isOffline = process.env.IS_OFFLINE === "true"

const SLACK_APP_SCOPES = [
  "app_mentions:read",
  "channels:history",
  "channels:read",
  "chat:write",
  "commands",
  "groups:history",
  "groups:read",
  "im:history",
  "im:read",
  "im:write",
  "mpim:history",
  "mpim:read",
  "users:read",
  "users:read.email",
  "channels:manage",
]

const USER_SCOPES = ["channels:history", "chat:write", "groups:history", "im:history", "im:read", "mpim:history", "mpim:read"]

const receiver = new ExpressReceiver({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  clientId: process.env.SLACK_CLIENT_ID,
  clientSecret: process.env.SLACK_CLIENT_SECRET,
  stateSecret: process.env.SLACK_STATE_SECRET,
  app: expressApp,
  scopes: SLACK_APP_SCOPES,
  installerOptions: {
    userScopes: USER_SCOPES,
    callbackOptions: { success: installer.success },
  },
  installationStore: isOffline ? new FileInstallationStore() : new DynamoDBInstallationStore(),
  // processBeforeResponse: true, // Required to avoid latency issues with AWS Lambda
})

const app = new App({
  receiver,
  logLevel: LogLevel[process.env.LOG_LEVEL] || LogLevel.WARN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
})

registerChatListeners(app)

registerAskListeners(app)

registerHomeListeners(app)

// Ask Alfred Anything
app.command(/^\/ask_aifred_anything*/, askAlfredAnythingCommand)
app.shortcut(/^ask_alfred_anything_.*/, askAlfredAnythingShortcut)

app.view("ask_aifred_anything", askAlfredAnythingView)

app.view("translate_modal", channelSelectSubmission)
app.action("translate_free_text_button", translateFreeTextAction)
app.view("translate_free_text_modal", translateFreeTextView)
app.view("select_language_modal", selectLanguageView)

app.action("radio_button_select", acknowledge)
app.view("thinking_modal", acknowledge)

app.view("translation_answer_modal", translationResultView)
app.view("ask_block", askFlowSubmission)
app.action("chat_action_ask_ask_everything", chatActionAskDispatch)
app.action("ask_aifred_anything_feedback_action", askAifredAnythingFeedbackActionDispatch)

app.view("elaborate_options_modal", elaborate.optionsView)

module.exports = app

/**
 * @param {App} app
 */
function registerChatListeners(app) {
  app.message("", ...messageMiddlewares, useInteractionMiddleware, chat.chatWithAIfred)
  app.event("app_mention", ...messageMiddlewares, useInteractionMiddleware, chat.chatWithAIfred)

  app.shortcut("action_aifred_chat", chat.chatWithAIfredShortcut)
  app.view(/chat_with_aifred_modal/, chat.chatWithAIfredView)

  app.message(subtype("message_changed"), ...messageMiddlewares, noUpdateMessage, useInteractionMiddleware, chat.chatWithAIfredModify)
  app.message(subtype("message_deleted"), ...messageMiddlewares, noDeleteMessagesByBot, chat.chatWithAIfredDelete)
}

/**
 * @param {App} app
 */
function registerAskListeners(app) {
  app.view(/aifred_ask_modal*/, ask.askAIfredView)
  app.command(/\/aifred-ask*/, ask.askAIfredCommand)
  app.shortcut("action_aifred_ask", ask.askAIfredShortcut)
  app.action(/aifred_ask_option*/, ask.askAIfredViewOption)
}

/**
 * @param {App} app
 */
function registerHomeListeners(app) {
  app.event("app_home_opened", home.handleHomeOpen)
  app.action("stripe_billing_session", acknowledge)

  app.action("home_add_action_or_instruction", home.handleAddInstructionOrAction)
  app.action(/^home_edit_or_delete_action_/, home.handleEditOrDeleteAction)
  app.action(/^home_edit_or_delete_instruction_/, home.handleEditOrDeleteInstruction)

  app.view("home_action_save", home.saveAction)
  app.view(/^home_action_update_/, home.updateAction)
  app.view(/^home_delete_action_/, home.deleteCustomAction)

  app.view("home_instruction_save", home.saveInstruction)
  app.view(/^home_delete_instruction_/, home.deleteCustomInstruction)
  app.view(/^home_instruction_update_/, home.updateInstruction)
}

/**
 * @param {AllMiddlewareArgs} param
 * @returns {Promise<void>}
 */
async function acknowledge({ ack, body, logger }) {
  try {
    await ack()
  } catch (error) {
    logger.warn(` - Error: `, error, body)
  }
}

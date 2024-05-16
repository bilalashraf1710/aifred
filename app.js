const { App, ExpressReceiver, LogLevel, subtype } = require("@slack/bolt")
const { FileInstallationStore } = require("@slack/oauth")
const { DynamoDBInstallationStore } = require("./src/middleware/installationStore")
const installer = require("./src/middleware/installerCallback")
const { expressApp } = require("./src/customRouter")
const { useInteractionMiddleware } = require("./src/middleware/interaction.middleware")
const { messageMiddlewares, noUpdateMessage, noDeleteMessagesByBot } = require("./src/middleware/message.middleware")
const { askAIfredCommand, askAIfredShortcut, askAIfredView, askAIfredViewOption } = require("./src/controllers/ask.controller")
const {
  chatWithAIfred,
  chatWithAIfredModify,
  chatWithAIfredDelete,
  chatWithAIfredShortcut,
  chatWithAIfredView,
} = require("./src/controllers/chat.controller")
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
const {
  aaaCommand,
  aaaShortcut,
  aaaFlowSelected,
  aaaSendAsMeAifred,
  aaaAcknowledgeOnly,
  aaaFeedbackActionDispatch,
  aaaChannelSelectSubmission,
  aaaReportResponse,
} = require("./src/controllers/askAnything.controller")
const {
  translationFreeTextActionDispatch,
  translationFreeTextSubmissionHandler,
  translationGenerateResults,
} = require("./src/controllers/translation.askAnything.controller")
const { askFlowSubmission, askChatActionDispatch, askAgainActionDispatch } = require("./src/controllers/ask.askAnything.controller")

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

const receiver = new ExpressReceiver({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  clientId: process.env.SLACK_CLIENT_ID,
  clientSecret: process.env.SLACK_CLIENT_SECRET,
  stateSecret: process.env.SLACK_STATE_SECRET,
  app: expressApp,
  scopes: SLACK_APP_SCOPES,
  installerOptions: {
    userScopes: ["channels:history", "chat:write", "groups:history", "im:history", "im:read", "mpim:history", "mpim:read", "channels:read"],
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

// chat
app.message("", ...messageMiddlewares, useInteractionMiddleware, chatWithAIfred)
app.event("app_mention", ...messageMiddlewares, useInteractionMiddleware, chatWithAIfred)

app.shortcut("action_aifred_chat", chatWithAIfredShortcut)
app.view(/chat_with_aifred_modal/, chatWithAIfredView)

app.message(subtype("message_changed"), ...messageMiddlewares, noUpdateMessage, useInteractionMiddleware, chatWithAIfredModify)
app.message(subtype("message_deleted"), ...messageMiddlewares, noDeleteMessagesByBot, chatWithAIfredDelete)

// ask
app.view(/aifred_ask_modal*/, askAIfredView)
app.command(/\/aifred-ask*/, askAIfredCommand)
app.shortcut("action_aifred_ask", askAIfredShortcut)
app.action(/aifred_ask_option*/, askAIfredViewOption)

// Home Tab Actions
app.action("home_add_action_or_instruction", handleAddInstructionOrAction)
app.action(/^home_edit_or_delete_action_/, handleEditOrDeleteAction)
app.action(/^home_edit_or_delete_instruction_/, handleEditOrDeleteInstruction)
app.action("stripe_billing_session", async ({ ack }) => {
  await ack()
})

// Home Tab Actions - Views
app.event("app_home_opened", handleHomeOpen)

app.view("home_action_save", saveAction)
app.view("home_instruction_save", saveInstruction)
app.view(/^home_delete_action_/, deleteCustomAction)
app.view(new RegExp(`^${ACTION_UPDATE}`), updateAction)
app.view(/^home_delete_instruction_/, deleteCustomInstruction)
app.view(new RegExp(`^${INSTRUCTION_UPDATE}`), updateInstruction)

// Ask Alfred Anything
app.command(/^\/ask_aifred_anything*/, aaaCommand)
app.shortcut(/^ask_alfred_anything_.*/, aaaShortcut)
app.action("translate_free_text_button", translationFreeTextActionDispatch)
app.action("aaa_radio_button_select", aaaAcknowledgeOnly)
app.action("ask_chat_action", askChatActionDispatch)
app.action("aaa_feedback_action", aaaFeedbackActionDispatch)
app.action("ask_again_action", askAgainActionDispatch)
app.view("ask_aifred_anything", aaaFlowSelected)
app.view("aaa_channel_select", aaaChannelSelectSubmission)
app.view("translate_free_text_modal", translationFreeTextSubmissionHandler)
app.view("translate_select_language_modal", translationGenerateResults)
app.view("aaa_result_modal", aaaSendAsMeAifred)
app.view("aaa_thinking_modal", aaaAcknowledgeOnly)
app.view("aaa_report_modal", aaaReportResponse)
app.view("ask_block", askFlowSubmission)

module.exports = app

const { App, ExpressReceiver, LogLevel, subtype, AllMiddlewareArgs } = require("@slack/bolt")
const { DynamoDBInstallationStore } = require("./src/middleware/installationStore")
const installer = require("./src/middleware/slack/installerCallback")
const { expressApp } = require("./src/customRouter")
const { useInteractionMiddleware } = require("./src/middleware/interaction.middleware")
const { messageMiddlewares, noUpdateMessage, noDeleteMessagesByBot } = require("./src/middleware/message.middleware")

const ask = require("./src/controllers/askAnything/ask.controller")
const chat = require("./src/controllers/chat.controller")
const home = require("./src/controllers/home.controller")
const customActions = require("./src/controllers/askAnything/custom-actions.controller")
const elaborate = require("./src/controllers/askAnything/elaborate.controller")
const translate = require("./src/controllers/askAnything/translation.controller")
const summarize = require("./src/controllers/askAnything/summarize.controller")
const askAnything = require("./src/controllers/askAnything")
const refine = require("./src/controllers/refine.controller")
const { useAuthMiddlewareForChatAndMention, useAuthMiddlewareForCommandAndShortcut } = require("./src/middleware/authMiddleware")
const { customLogger } = require("./src/services/customLogger.service")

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

const USER_SCOPES = [
  "channels:history",
  "chat:write",
  "groups:history",
  "im:history",
  "im:read",
  "mpim:history",
  "mpim:read",
  "channels:read",
  "groups:read",
]

const receiver = new ExpressReceiver({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  clientId: process.env.SLACK_CLIENT_ID,
  clientSecret: process.env.SLACK_CLIENT_SECRET,
  stateSecret: process.env.SLACK_STATE_SECRET,
  app: expressApp,
  scopes: SLACK_APP_SCOPES,
  installerOptions: {
    userScopes: USER_SCOPES,
    directInstall: true,
    callbackOptions: { success: installer.success },
  },
  installationStore: new DynamoDBInstallationStore(),
  // processBeforeResponse: true, // Required to avoid latency issues with AWS Lambda
})

const app = new App({
  receiver,
  logLevel: LogLevel[process.env.LOG_LEVEL] || LogLevel.WARN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  logger: customLogger,
})

registerChatListeners(app)
//registerAskListeners(app)
registerHomeListeners(app)
registerAskAnythingListeners(app)
app.event("tokens_revoked", async ({ logger, context, payload }) => {
  const store = new DynamoDBInstallationStore()
  const id = context.isEnterpriseInstall ? context.enterpriseId : context.teamId
  let tokens = payload.tokens.oauth
  tokens = tokens.length > 0 ? tokens : payload.tokens.bot
  const deletionPromises = tokens.map((userId) => {
    return store.deleteInstallation(id, userId, logger)
  })

  await Promise.allSettled(deletionPromises)
})

module.exports = app

/**
 * @param {App} app
 */
function AARegisterRefineListeners(app) {
  app.view("refine_text_modal", refine.refineTextView)
  app.action("refine_again_text_button", refine.refineAgainActionDispatch)
  app.view({ callback_id: "aaa_result_modal", type: "view_closed" }, refine.clearRefineText)
}

/**
 * @param {App} app
 */
function AARegisterSummarizeListeners(app) {
  app.view("summarize_select", summarize.summarizeSubmissionHandler)
  app.action("change_style_text_button", summarize.changeSummaryStyleHandler)
}

/**
 * @param {App} app
 */
function AARegisterTranslateListeners(app) {
  app.action("translate_free_text_button", translate.translationFreeTextActionDispatch) // on click of free text translation button
  app.view("translate_free_text_modal", translate.translationFreeTextSubmissionHandler)
  app.view("translate_select_language_modal", translate.generateTranslationResults) // trigger on the select of language
  app.action("translation_result_go_back", translate.goBackFromTranslationResult)
}

/**
 * @param {App} app
 */
function AARegisterAskListeners(app) {
  app.action("ask_chat_action", ask.askChatActionDispatch)
  app.action("ask_again_action", ask.askAgainActionDispatch)
  app.view("ask_block", ask.askFlowSubmission)
}

/**
 * @param {App} app
 */
function AARegisterElaborateListeners(app) {
  app.view("elaborate_options_modal", elaborate.optionsView)
  app.action("elaborate_again", elaborate.againAction)
  app.action("elaborate_ask_question", elaborate.askQuestionAction)
}

/**
 * @param {App} app
 */
function AARegisterCustomActionListeners(app) {
  app.action("create_action_button", customActions.createNewAction)
  app.action("go_back_custom_action_result", customActions.goBackFromCustomActionResult)
  app.view("custom_action_selected", customActions.getCustomActionResult)
}

/**
 * @param {App} app
 */
function registerChatListeners(app) {
  app.message("", ...messageMiddlewares, useAuthMiddlewareForChatAndMention, useInteractionMiddleware, chat.chatWithAIfred)
  app.event("app_mention", ...messageMiddlewares, useAuthMiddlewareForChatAndMention, useInteractionMiddleware, chat.chatWithAIfred)

  // app.shortcut("action_aifred_chat", chat.chatWithAIfredShortcut)
  // app.view(/chat_with_aifred_modal/, chat.chatWithAIfredView)

  app.message(subtype("message_changed"), ...messageMiddlewares, noUpdateMessage, useInteractionMiddleware, chat.chatWithAIfredModify)
  app.message(subtype("message_deleted"), ...messageMiddlewares, noDeleteMessagesByBot, chat.chatWithAIfredDelete)
}

/**
 * @param {App} app
 */
// function registerAskListeners(app) {
//   app.command(/\/aifred-ask*/, ask.askAIfredCommand)
//   app.shortcut("action_aifred_ask", ask.askAIfredShortcut)

//   app.view(/aifred_ask_modal*/, ask.askAIfredView)
//   app.action(/aifred_ask_option*/, ask.askAIfredViewOption)
// }

/**
 * @param {App} app
 */
function registerHomeListeners(app) {
  app.event("app_home_opened", home.handleHomeOpen)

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
 * @param {App} app
 */
function registerAskAnythingListeners(app) {
  app.command(/^\/ask_alfred_anything_c*/, useAuthMiddlewareForCommandAndShortcut, useInteractionMiddleware, askAnything.aaaCommand)
  app.command("/reply_with_alfred", useAuthMiddlewareForCommandAndShortcut, useInteractionMiddleware, askAnything.refineCommand)
  app.command("/alfred_help", useAuthMiddlewareForCommandAndShortcut, useInteractionMiddleware, askAnything.helpCommand)
  app.shortcut("reply_with_alfred", useAuthMiddlewareForCommandAndShortcut, useInteractionMiddleware, askAnything.refineShortcut)

  app.shortcut(/^ask_alfred_anything_.*/, useAuthMiddlewareForCommandAndShortcut, useInteractionMiddleware, askAnything.aaaShortcut)

  app.view("ask_aifred_anything", askAnything.aaaMainOptionSelected) // On First screen option submission
  app.view("aaa_channel_select", askAnything.aaaChannelSelectSubmission)
  app.view("aaa_result_modal", askAnything.aaaSendAsMeAifred)
  app.view("aaa_bug_report_modal", askAnything.aaaBugReportResponse) // On bug feedback submission

  app.action("back_to_main_screen", askAnything.goBackToMainScreen)
  app.action("back_to_channel_select", askAnything.aaaBackToChannelSelect)
  app.action("aaa_result_feedback_action", askAnything.processSentimentWrapper)

  // acknowledge all acknowledgeable actions and views
  app.action(/^acknowledgeable/i, acknowledge)
  app.view("aaa_thinking_modal", acknowledge)

  AARegisterTranslateListeners(app)
  AARegisterAskListeners(app)
  AARegisterElaborateListeners(app)
  AARegisterCustomActionListeners(app)
  AARegisterSummarizeListeners(app)
  AARegisterRefineListeners(app)
}

/**
 * @param {AllMiddlewareArgs} param
 * @returns {Promise<void>}
 */
async function acknowledge({ ack, body, logger }) {
  try {
    logger.info("", { message: "Just acknowledging the event", section: "acknowledge", userId: body.user.id })
    await ack()
  } catch (e) {
    logger.warn(` Error Occurred - acknowledge: `, e)
  }
}

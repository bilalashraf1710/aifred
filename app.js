const { App, ExpressReceiver, LogLevel, subtype, AllMiddlewareArgs } = require("@slack/bolt")
const { FileInstallationStore } = require("@slack/oauth")
const { DynamoDBInstallationStore } = require("./src/middleware/installationStore")
const installer = require("./src/middleware/slack/installerCallback")
const { expressApp } = require("./src/customRouter")
const { useInteractionMiddleware } = require("./src/middleware/interaction.middleware")
const { messageMiddlewares, noUpdateMessage, noDeleteMessagesByBot } = require("./src/middleware/message.middleware")
const Mixpanel = require("./src/services/mixpanel.service")

const ask = require("./src/controllers/askAnything/ask.controller")
const chat = require("./src/controllers/chat.controller")
const home = require("./src/controllers/home.controller")
const customActions = require("./src/controllers/askAnything/custom-actions.controller")
const elaborate = require("./src/controllers/askAnything/elaborate.controller")
const translate = require("./src/controllers/askAnything/translation.controller")
const summarize = require("./src/controllers/askAnything/summarize.controller")
const askAnything = require("./src/controllers/askAnything")
const refine = require("./src/controllers/refine.controller")
const SentryService = require("./src/services/sentry.service")
const { customLogger } = require("./src/services/customLogger.service")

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
    callbackOptions: { success: installer.success },
  },
  installationStore: isOffline ? new FileInstallationStore() : new DynamoDBInstallationStore(),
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

module.exports = app

const inputBlock = {
  type: "input",
  block_id: "rich_text_block",
  label: {
    type: "plain_text",
    text: "Refined Text",
  },
  element: {
    type: "rich_text_input",
    action_id: "rich_text_input_action",
    initial_value: {
      type: "rich_text",
      elements: [],
    },

    focus_on_load: false,
  },
}

/**
 * @param {App} app
 */
function AARegisterRefineListeners(app) {
  app.view("refine_text_modal", refine.refineTextView)
  app.action("refine_again_text_button", refine.refineAgainActionDispatch)

  app.action("edit_result", async ({ ack, body, client }) => {
    try {
      await ack()
      Mixpanel.track("action - aaa - edit the result", { message: "Edit the produced result" })

      SentryService.captureEventWrapper({
        message: "Edit the produced result",
        section: "action - aaa - edit the result",
        userId: body.user.id,
      })
      const view = body.view
      const previousBlock = view.blocks[1]
      inputBlock.element.initial_value = previousBlock
      view.blocks[1] = inputBlock
      view.blocks = view.blocks.filter((_, index) => index !== 2)
      const { id, team_id, state, hash, previous_view_id, root_view_id, app_id, app_installed_team_id, bot_id, ...rest } = view
      await client.views.update({ external_id: body.view.external_id, view: rest })
    } catch (e) {
      console.log("\n\n Error Occurred - aaa - edit_result: ", e)
      SentryService.captureException("Error Occurred - aaa - edit_result:  ", e)
      Mixpanel.track("Error", { message: `Error Occurred - aaa - edit_result:   ${e}` })
    }
  })
}

/**
 * @param {App} app
 */
function AARegisterSummarizeListeners(app) {
  app.view("summarize_select", summarize.summarizeSubmissionHandler)
  app.action("additional_options", acknowledge)
  app.action("summary_style", acknowledge)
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
  app.action("elaborate_option_select", acknowledge)
}

/**
 * @param {App} app
 */
function AARegisterCustomActionListeners(app) {
  app.action("create_action_button", customActions.createNewAction)
  app.action("list_actions", acknowledge)
  app.action("go_back_custom_action_result", customActions.goBackFromCustomActionResult)
  app.view("custom_action_selected", customActions.getCustomActionResult)
}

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
  app.action("stripe_billing_session", acknowledge)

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
  app.command(/^\/ask_aifred_anything*/, useInteractionMiddleware, askAnything.aaaCommand)
  app.shortcut(/^ask_alfred_anything_.*/, useInteractionMiddleware, askAnything.aaaShortcut)
  app.action("back_to_main_screen", askAnything.goBackToMainScreen)

  app.view("ask_aifred_anything", askAnything.aaaMainOptionSelected) // On First screen option submission
  app.view("aaa_channel_select", askAnything.aaaChannelSelectSubmission)
  app.view("aaa_result_modal", askAnything.aaaSendAsMeAifred)
  app.view("aaa_bug_report_modal", askAnything.aaaBugReportResponse) // On bug feedback submission

  app.view("aaa_thinking_modal", acknowledge)
  app.action("feedback_action_action", acknowledge)
  app.action("aaa_radio_button_select", acknowledge)

  app.action("back_to_channel_select", askAnything.aaaBackToChannelSelect)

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
    Mixpanel.track("acknowledge", { message: "Just acknowledging the event" })
    SentryService.captureEventWrapper({ message: "Just acknowledging the event", section: "acknowledge", userId: body.user.id })
    await ack()
  } catch (e) {
    logger.warn(` Error Occurred - acknowledge:   `, e)
    Mixpanel.track("Error", { message: `Error Occurred - acknowledge:   ${e}` })
    SentryService.captureException("Error Occurred - acknowledge:   ", e)
  }
}

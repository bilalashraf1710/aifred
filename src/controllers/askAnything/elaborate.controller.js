const { AllMiddlewareArgs, SlackActionMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { ElaboratePrompts, ElaborateOptions } = require("../../utils/prompts/elaborate.prompts")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getAskModal } = require("../../utils/blocks/askAnything/askBlocks")
const { createRichText } = require("../../utils/askAifredAnything")
const { getElaborateOptionsModal, getElaborateResultModal } = require("../../utils/blocks/askAnything/elaborateBlocks")
const { performCommonExecution } = require(".")
const SentryService = require("../../services/sentry.service")
const Mixpanel = require("../../services/mixpanel.service")

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function elaborateOptionsView({ ack, view, client, logger, context, body }) {
  try {
    Mixpanel.track("view - elaborate - result", { message: "Data sent to be elaborated " })
    SentryService.captureEventWrapper({
      message: "Data sent to be elaborated ",
      section: "view - elaborate - result",
      userId: body.user.id,
    })
    const pm = JSON.parse(view.private_metadata)
    const option = view.state.values.elaborate_options.elaborate_option_select.selected_option.value
    pm.aaaMeta.elaborate = option

    const { channelName, external_id } = await performCommonExecution({
      ack,
      client,
      token: context.userToken,
      userId: body.user.id,
      pm,
      metaPayload: { messageContext: pm.messageContext || "", elaborate: option },
    })

    const private_metadata = JSON.stringify({ ...pm, elaborateOption: option })

    const elements = (await getElaborateResponse(client, context.userToken, private_metadata)) ?? []

    const updatedView = getElaborateResultModal(elements, private_metadata, pm.selectedOption, channelName)

    Mixpanel.track("navigating to elaborate result modal")
    SentryService.captureMessage("navigating to elaborate result modal")
    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    logger.warn(" Error Occurred - aaa - elaborateOptionsView: ", e)
    Mixpanel.track("Error", { message: `  Error Occurred - aaa - elaborateOptionsView:  ${e}` })
    SentryService.captureException(" Error Occurred - aaa - elaborateOptionsView: ", e)
  }
}

/**
 * @param {string} private_metadata
 * @returns {Promise<object[]>}
 */
async function getElaborateResponse(client, token, private_metadata) {
  const pm = JSON.parse(private_metadata)

  const result = await getMessagesFromContext({ client, token, private_metadata: pm })

  if (!result) {
    const message = getEmptyMessageFromContext(pm.messageContext)
    return [createRichText(message)]
  }

  const messages = result.flat(2)

  /** @type {ElaborateOptions} */
  const promptType = pm.elaborateOption
  const { prompt, config } = ElaboratePrompts[promptType] ?? {}

  const response = await invokeAgainstTarget(prompt, { context: messages, input: prompt }, config)
  //   response = await replaceIdsWithNames(response, client)

  return response.split("\n").map((res) => createRichText(`${res}\n`))
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function elaborateAgainAction({ ack, client, logger, body }) {
  try {
    await ack()
    Mixpanel.track("action - elaborate - go back", { message: "Going back to change elaborate options" })
    SentryService.captureEventWrapper({
      message: "Going back to change elaborate options",
      section: "action - elaborate - go back",
      userId: body.user.id,
    })
    const private_metadata = body.view.private_metadata
    const pm = JSON.parse(private_metadata)

    const view = getElaborateOptionsModal(private_metadata, pm?.aaaMeta?.elaborate)

    Mixpanel.track("navigating to elaborate options modal")
    SentryService.captureMessage("navigating to elaborate options modal")
    await client.views.update({ external_id: body.view.external_id, view })
  } catch (e) {
    Mixpanel.track("Error", { message: `Error Occurred - aaa - elaborateAgainAction:  ${e}` })
    logger.warn(" Error Occurred - aaa - elaborateAgainAction: ", e)
    SentryService.captureException("Error Occurred - aaa - elaborateAgainAction: ", e)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function elaborateAskQuestionAction({ ack, client, body, logger }) {
  try {
    await ack()
    Mixpanel.track("action - elaborate - ask question", { message: "Going to ask flow from elaborate" })
    SentryService.captureEventWrapper({
      message: "Going to ask flow from elaborate",
      section: "action - elaborate - ask question",
      userId: body.user.id,
    })
    const pm = JSON.parse(body.view.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, selectedOption: "ask", elaborateOption: undefined })

    const view = getAskModal(private_metadata)

    Mixpanel.track("navigating to ask modal from elaborate")
    SentryService.captureMessage("navigating to ask modal from elaborate")
    await client.views.update({ external_id: body.view.external_id, view })
  } catch (e) {
    Mixpanel.track("Error", { message: ` Error Occurred - aaa - elaborateAskQuestionAction:  ${e}` })
    logger.warn("Error Occurred - aaa - elaborateAskQuestionAction: ", e)
    SentryService.captureException("Error Occurred - aaa - elaborateAskQuestionAction: ", e)
  }
}

module.exports = {
  optionsView: elaborateOptionsView,
  againAction: elaborateAgainAction,
  askQuestionAction: elaborateAskQuestionAction,
}

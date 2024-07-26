const { AllMiddlewareArgs, SlackActionMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { ElaboratePrompts, ElaborateOptions } = require("../../utils/prompts/elaborate.prompts")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getAskModal } = require("../../utils/blocks/askAnything/askBlocks")
const { createRichText } = require("../../utils/askAifredAnything")
const { getElaborateOptionsModal, getElaborateResultModal } = require("../../utils/blocks/askAnything/elaborateBlocks")
const { performCommonExecution } = require(".")
const { LOGGER_INVOKER, LOGGER_ACTION, LOGGER_STEP } = require("../../utils/enums/customLogger.enum")

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function elaborateOptionsView({ ack, view, client, logger, context }) {
  try {
    const { teamId, userId } = context
    logger.info("", {
      message: "Data sent to be elaborated ",
      section: "view",
      userId,
    })
    const pm = JSON.parse(view.private_metadata)
    const option = view.state.values.elaborate_options.acknowledgeable_elaborate_option_select.selected_option.value

    logger.logEvent({
      event: "alfredElaborate",
      teamId,
      operationId: pm.operationId,
      distinct_id: userId,
      functionName: "elaborateOptionsView",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.EXECUTE,
      step: LOGGER_STEP.REQUEST,
      option,
    })

    pm.aaaMeta.elaborate = option

    const { external_id } = await performCommonExecution({
      ack,
      userId,
      pm,
      metaPayload: { messageContext: pm.messageContext || "", elaborate: option },
    })

    const private_metadata = JSON.stringify({ ...pm, elaborateOption: option })

    const elements = (await getElaborateResponse(client, context.userToken, private_metadata)) ?? []

    const updatedView = getElaborateResultModal(elements, private_metadata, pm.selectedOption)

    logger.info("", { message: "navigating to elaborate result modal" })

    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    logger.error(" Error Occurred - aaa - elaborateOptionsView: ", e)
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
async function elaborateAgainAction({ ack, client, logger, body, context }) {
  try {
    await ack()

    const { private_metadata } = body.view
    const pm = JSON.parse(private_metadata)
    const { userId, teamId } = context

    logger.info("", {
      message: "Going back to change elaborate options",
      section: "action",
      userId,
    })

    logger.logEvent({
      event: "alfredElaborate",
      teamId,
      operationId: pm.operationId,
      distinct_id: userId,
      functionName: "elaborateAgainAction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.BACK,
      step: LOGGER_STEP.RESPONSE,
    })

    const view = getElaborateOptionsModal(private_metadata, pm?.aaaMeta?.elaborate)

    logger.info("", { message: "navigating to elaborate options modal" })

    await client.views.update({ external_id: body.view.external_id, view })
  } catch (e) {
    logger.error(" Error Occurred - aaa - elaborateAgainAction: ", e)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function elaborateAskQuestionAction({ ack, client, body, logger, context }) {
  try {
    await ack()
    const { teamId, userId } = context
    logger.info("", {
      message: "Going to ask flow from elaborate",
      section: "action",
      userId,
    })
    const pm = JSON.parse(body.view.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, selectedOption: "ask", elaborateOption: undefined })

    const view = getAskModal(private_metadata)

    logger.info("", { message: "navigating to  ask modal from elaborate" })

    await client.views.update({ external_id: body.view.external_id, view })

    logger.logEvent({
      event: "alfredElaborate",
      teamId,
      operationId: pm.operationId,
      distinct_id: userId,
      functionName: "elaborateAskQuestionAction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.ASK,
      step: LOGGER_STEP.RESPONSE,
    })
  } catch (e) {
    logger.error("Error Occurred - aaa - elaborateAskQuestionAction: ", e)
  }
}

module.exports = {
  optionsView: elaborateOptionsView,
  againAction: elaborateAgainAction,
  askQuestionAction: elaborateAskQuestionAction,
}

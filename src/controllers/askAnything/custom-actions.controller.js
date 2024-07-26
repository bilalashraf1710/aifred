const { performCommonExecution, getCustomActionsModal } = require(".")
const { actionRepository } = require("../../repositories/action.repository")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { createRichText } = require("../../utils/askAifredAnything")
const { getCustomActionResultModal } = require("../../utils/blocks/askAnything/customActionsBlocks")
const { getActionView } = require("../../utils/blocks/homeBlocks")
const requireText = require("require-text")
const { LOGGER_INVOKER, LOGGER_STEP, LOGGER_ACTION } = require("../../utils/enums/customLogger.enum")
const customActionPrompt = requireText("../../assets/prompts/ask/customActionPrompt.txt", require)

const createNewAction = async ({ ack, body, client, logger, context }) => {
  try {
    await ack()

    const { userId, teamId } = context

    logger.info("", {
      message: "Create new action button clicked ",
      section: "action",
      userId,
    })
    const { external_id, private_metadata } = body.view
    const pm = JSON.parse(private_metadata)

    logger.logEvent({
      event: "alfredDefineCustomAction",
      operationId: pm.operationId,
      teamId,
      distinct_id: userId,
      functionName: "createNewAction",
      invoker: LOGGER_INVOKER.CUSTOM_ACTION,
      action: LOGGER_ACTION.CLICK,
      step: LOGGER_STEP.REQUEST,
    })

    const view = getActionView()

    logger.info("", { message: "navigating to create action modal" })

    await client.views.update({ external_id, view })
  } catch (e) {
    logger.error("\n\n Error Occurred - aaa - createNewAction: ", e)
  }
}

const goBackFromCustomActionResult = async ({ ack, body, client, logger, context }) => {
  try {
    await ack()
    const pm = JSON.parse(body.view.private_metadata)
    const { teamId, userId } = context

    logger.info("", {
      message: "Going back to adjust options",
      section: "action",
      userId,
    })

    logger.logEvent({
      event: "alfredCustomAction",
      operationId: pm.operationId,
      teamId,
      distinct_id: userId,
      functionName: "goBackFromCustomActionResult",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.BACK,
      step: LOGGER_STEP.RESPONSE,
    })

    const view = await getCustomActionsModal(userId, body.view.private_metadata, pm.customActionId)

    logger.info("", { message: "navigating to customs action listing modal" })

    await client.views.update({ external_id: body.view.external_id, view })
  } catch (e) {
    logger.error("\n\n Error Occurred - aaa - goBackFromCustomActionResult: ", e)
  }
}

const getCustomActionResult = async ({ ack, view, client, context, logger }) => {
  try {
    const { userId, teamId } = context
    logger.info("", {
      message: "Processing data to show result",
      section: "view",
      userId,
    })

    const pm = JSON.parse(view.private_metadata)

    const { external_id } = await performCommonExecution({
      ack,
      userId,
      pm,
      metaPayload: { messageContext: pm.messageContext || "" },
    })

    const actionId = view.state.values.custom_action_list.acknowledgeable_list_actions.selected_option.value
    pm.customActionId = actionId

    const private_metadata = JSON.stringify(pm)

    const action = await actionRepository.get({ id: actionId, userId })

    logger.logEvent({
      event: "alfredCustomAction",
      teamId,
      operationId: pm.operationId,
      distinct_id: userId,
      functionName: "getCustomActionResult",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.EXECUTE,
      step: LOGGER_STEP.REQUEST,
      option: actionId,
    })

    const result = await getMessagesFromContext({ client, token: context.userToken, private_metadata: pm })
    let elements
    if (!result) {
      const message = getEmptyMessageFromContext(pm.messageContext)
      elements = [createRichText(message)]
    } else {
      const prompt = action?.prompt || ""
      let messages = result.flat(2)
      const response = await invokeAgainstTarget(customActionPrompt, { context: messages, input: prompt })
      //     response = await replaceIdsWithNames(response, client)

      elements = response.split("\n").map((res) => createRichText(`${res}\n`)) ?? []
    }

    const updatedView = getCustomActionResultModal(elements, private_metadata, pm.selectedOption)

    logger.info("", { message: "navigating to custom action result modal" })

    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    logger.error("\n\n  Error Occurred - aaa -  getCustomActionResult: ", e)
  }
}

module.exports = { createNewAction, getCustomActionResult, goBackFromCustomActionResult }

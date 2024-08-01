const { AllMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { performCommonExecution, getRefineInitialValues, createMetaData } = require(".")
const { aaaMetaRepository } = require("../../repositories/aaa-meta.repository")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getRefineModal, getRefineResultModal } = require("../../utils/blocks/askAnything/refineBlocks")
const requireText = require("require-text")
const { goingBackModal } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { AskAnythingType, SelectedOption } = require("../../utils/enums/askAnything.enum")
const { LOGGER_INVOKER, LOGGER_ACTION, LOGGER_STEP } = require("../../utils/enums/customLogger.enum")
const { getText } = require("../../utils/slack")
const refinePrompt = requireText("../../assets/prompts/ask/refinePrompt1.txt", require)

function extractValueAndText(obj) {
  return {
    value: obj.value,
    text: obj.text.text.replace(/:.*?:/g, ""),
  }
}

async function clearRefineText({ ack, body }) {
  await ack()
  await aaaMetaRepository.update({ userId: body.user.id }, { refineText: "" })
}

async function refineAgainActionDispatch({ ack, body, client, logger, context }) {
  try {
    await ack()

    const { private_metadata, external_id } = body.view
    const pm = JSON.parse(private_metadata)
    const { teamId, userId } = context

    logger.info("", {
      message: "Going back to change options",
      section: "action",
      userId,
    })

    logger.logEvent({
      event: "alfredReply",
      operationId: pm.operationId,
      teamId,
      distinct_id: userId,
      functionName: "refineAgainActionDispatch",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.BACK,
      step: LOGGER_STEP.RESPONSE,
    })

    const { initialScope, initialTone } = getRefineInitialValues(pm)

    const { refineText } = await aaaMetaRepository.get({ userId })
    const initialText = JSON.parse(refineText)
    await aaaMetaRepository.update({ userId }, { refineText: "" })

    const view = getRefineModal({ private_metadata, initialScope, initialTone, initialText })

    logger.info("", { message: "navigating to refine modal" })

    await client.views.update({
      external_id,
      view: goingBackModal,
    })

    await client.views.update({
      external_id: goingBackModal.external_id,
      view,
    })
  } catch (e) {
    logger.error("\n\n Error Occurred - aaa - refineAgainActionDispatch: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function refineTextView({ ack, view, client, logger, context }) {
  try {
    const { userId, teamId } = context
    const pm = JSON.parse(view.private_metadata)

    logger.info("", { message: "Text sent to be Refined", section: "view", userId })
    logger.logEvent({
      event: "alfredReply",
      operationId: pm.operationId,
      teamId,
      distinct_id: userId,
      functionName: "refineTextView",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.EXECUTE,
      step: LOGGER_STEP.REQUEST,
    })
    const values = view.state.values
    //     const refineText = " values.text_input_refine.plain_text_input_action.value"
    //     const refineText = values.text_input_refine.plain_text_input_action.value
    const refineTextObj = values.rich_text_block.rich_text_input_action.rich_text_value.elements
    const refineText = JSON.stringify(refineTextObj)
    const { value: refineStyle, text: refineStyleText } = extractValueAndText(values.style_selection.scope.selected_option)
    const { value: refineTone, text: refineToneText } = extractValueAndText(values.tone_selection.tone.selected_option)

    const additionalContext = values?.more_details_input?.more_details_input_action?.value
    const moreDetails = additionalContext
      ? `More Details/Context to help you better understand the requirements of the Refined Text: ${additionalContext}`
      : ""
    pm.aaaMeta.refine = JSON.stringify({ refineStyle, refineTone })
    pm.refineAdditionalContext = additionalContext
    pm.refineText = refineTextObj?.reduce((text, b) => text + getText(b?.elements), "")
    const private_metadata = JSON.stringify(pm)

    const metaPayload = {}
    const previousData = await aaaMetaRepository.get({ userId })
    const previousMetaPayload = JSON.parse(previousData?.refine || "{}")
    if (pm?.channel) {
      previousMetaPayload[pm.channel] = { refineStyle, refineTone }
      metaPayload.refine = JSON.stringify(previousMetaPayload)
    }

    const { external_id } = await performCommonExecution({
      ack,
      client,
      token: context.userToken,
      userId,
      pm,
      metaPayload,
    })

    await aaaMetaRepository.update({ userId }, { refineText })

    const { elements } = (await getRefineResponse({ refineStyleText, refineToneText, refineText, moreDetails })) ?? []
    const updatedView = getRefineResultModal({ elements, private_metadata })

    logger.info("", { message: "navigating to refine result modal" })

    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    logger.error("Error Occurred - aaa - refineTextView: ", e)
  }
}

/**
 * @param {string} private_metadata
 * @returns {Promise<object[]>}
 */
async function getRefineResponse({ refineStyleText, refineToneText, refineText, moreDetails }) {
  const response = await invokeAgainstTarget(refinePrompt, {
    refineStyle: refineStyleText,
    refineTone: refineToneText,
    refineText,
    moreDetails,
  })
  //   response = await replaceIdsWithNames(response, client)

  const res = response.match(/{.*}/s)?.[0] || null

  const json = JSON.parse(res)

  return json
}

/**
 * @param {SlackCommandMiddlewareArgs & AllMiddlewareArgs} param
 */
async function refineCommand({ client, body, logger, command, context }) {
  try {
    const { userId, teamId } = context
    logger.info("", { message: "reply with alfred command triggered", section: "command", userId })

    const channel = command.channel_id
    const initialPm = { type: AskAnythingType.COMMAND, channel, isRefineFlow: true, selectedOption: SelectedOption.REFINE }

    const { private_metadata } = await createMetaData({ userId, channel, pm: initialPm })

    const pm = JSON.parse(private_metadata)
    const { initialScope, initialTone } = getRefineInitialValues(pm)

    const updatedView = getRefineModal({ private_metadata, initialScope, initialTone, initialCommandText: body?.text || "" })

    logger.info("", { message: "navigating to refine modal" })
    await client.views.open({ trigger_id: body.trigger_id, view: updatedView })

    logger.logEvent({
      event: "alfredReply",
      operationId: pm.operationId,
      teamId,
      distinct_id: userId,
      functionName: "refineCommand",
      invoker: LOGGER_INVOKER.COMMAND,
      action: LOGGER_ACTION.CLICK,
    })
  } catch (e) {
    logger.error("Error Occurred - aaa - refineCommand", e)
  }
}

/**
 * @param {SlackShortcutMiddlewareArgs & AllMiddlewareArgs} param
 */
async function refineShortcut({ client, body, shortcut, logger, context }) {
  try {
    const { userId, teamId } = context

    logger.info("", { message: "aaa shortcut triggered", section: "shortcut", userId })

    const channel = shortcut?.channel?.id
    let pm = { type: AskAnythingType.GLOBAL, isRefineFlow: true, selectedOption: SelectedOption.REFINE } // Default global command
    const isMessageShortcut = body.type === "message_action"
    // for a specific message
    if (isMessageShortcut) {
      pm = {
        ...pm,
        channel,
        message: shortcut.message_ts,
        type: AskAnythingType.MESSAGE,
        thread: body.message.thread_ts || body.message.ts,
      }
    }

    const { private_metadata } = await createMetaData({ userId, channel, pm })
    const updatedPm = JSON.parse(private_metadata)

    const { initialScope, initialTone } = getRefineInitialValues(updatedPm)
    const updatedView = getRefineModal({ private_metadata, initialScope, initialTone })

    logger.info("", { message: "navigating to refine modal" })
    await client.views.open({ trigger_id: body.trigger_id, view: updatedView })

    logger.logEvent({
      event: "alfredReply",
      teamId,
      operationId: updatedPm.operationId,
      distinct_id: userId,
      functionName: "refineShortcut",
      invoker: isMessageShortcut ? LOGGER_INVOKER.MESSAGE_SHORTCUT : LOGGER_INVOKER.GLOBAL_SHORTCUT,
      action: LOGGER_ACTION.CLICK,
    })
  } catch (e) {
    logger.error("Error Occurred - aaa refineShortcut: ", e)
  }
}

module.exports = { refineTextView, refineAgainActionDispatch, clearRefineText, refineShortcut, refineCommand }

const { AllMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { performCommonExecution, getRefineInitialValues, createMetaData } = require("./askAnything")
const { aaaMetaRepository } = require("../repositories/aaa-meta.repository")
const { invokeAgainstTarget } = require("../services/langChain")
const { getRefineModal, getRefineResultModal } = require("../utils/blocks/askAnything/refineBlocks")
const requireText = require("require-text")
const { goingBackModal } = require("../utils/blocks/askAnything/askAifredAnythingBlocks")
const { AskAnythingType } = require("../utils/enums/askAnything.enum")
const refinePrompt = requireText("../assets/prompts/ask/refinePrompt1.txt", require)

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

async function refineAgainActionDispatch({ ack, body, client, logger }) {
  try {
    await ack()
    const userId = body.user.id

    logger.info("", {
      message: "Going back to change options",
      section: "action",
      userId,
    })

    const { private_metadata, external_id } = body.view

    const pm = JSON.parse(private_metadata)
    const { initialScope, initialTone } = getRefineInitialValues(pm)

    const { refineText } = await aaaMetaRepository.get({ userId })
    const initialText = JSON.parse(refineText)
    await aaaMetaRepository.update({ userId }, { refineText: "" })

    const view = getRefineModal({ private_metadata, initialScope, initialTone, initialText, isAgain: true })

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
    logger.warn("\n\n Error Occurred - aaa - refineAgainActionDispatch: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function refineTextView({ ack, view, client, logger, context, body }) {
  try {
    logger.info("", { message: "Text sent to be Refined", section: "view", userId: body.user.id })

    const values = view.state.values
    const userId = body.user.id
    //     const refineText = " values.text_input_refine.plain_text_input_action.value"
    //     const refineText = values.text_input_refine.plain_text_input_action.value

    const refineText = JSON.stringify(values.rich_text_block.rich_text_input_action.rich_text_value.elements)
    const { value: refineStyle, text: refineStyleText } = extractValueAndText(values.style_selection.scope.selected_option)
    const { value: refineTone, text: refineToneText } = extractValueAndText(values.tone_selection.tone.selected_option)

    const additionalContext = values?.more_details_input?.more_details_input_action?.value
    const moreDetails = additionalContext
      ? `More Details/Context to help you better understand the requirements of the Refined Text: ${additionalContext}`
      : ""
    const pm = JSON.parse(view.private_metadata)
    pm.aaaMeta.refine = JSON.stringify({ refineStyle, refineTone })
    pm.refineAdditionalContext = additionalContext
    const private_metadata = JSON.stringify(pm)

    const metaPayload = {}
    const previousData = await aaaMetaRepository.get({ userId })
    const previousMetaPayload = JSON.parse(previousData?.refine || "{}")
    if (pm?.channel) {
      previousMetaPayload[pm.channel] = { refineStyle, refineTone }
      metaPayload.refine = JSON.stringify(previousMetaPayload)
    }

    const { channelName, external_id } = await performCommonExecution({
      ack,
      client,
      token: context.userToken,
      userId,
      pm,
      metaPayload,
    })

    await aaaMetaRepository.update({ userId }, { refineText })

    const { elements } = (await getRefineResponse({ refineStyleText, refineToneText, refineText, moreDetails })) ?? []
    const updatedView = getRefineResultModal({ elements, private_metadata, channelName })

    logger.info("", { message: "navigating to refine result modal" })

    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    logger.warn("Error Occurred - aaa - refineTextView: ", e)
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
    logger.info("", { message: "reply with alfred command triggered", section: "command", userId: context.userId })

    const channel = command.channel_id
    const { userId } = context
    const pm = { type: AskAnythingType.COMMAND, channel, isRefineFlow: true }

    const { private_metadata } = await createMetaData({ userId, channel, pm })

    const { initialScope, initialTone } = getRefineInitialValues(JSON.parse(private_metadata))

    const updatedView = getRefineModal({ private_metadata, initialScope, initialTone, initialCommandText: body?.text || "" })

    logger.info("", { message: "navigating to refine modal" })
    await client.views.open({ trigger_id: body.trigger_id, view: updatedView })
  } catch (e) {
    logger.warn("Error Occurred - aaa - refineCommand", e)
  }
}

/**
 * @param {SlackShortcutMiddlewareArgs & AllMiddlewareArgs} param
 */
async function refineShortcut({ client, body, shortcut, logger, context }) {
  try {
    logger.info("", { message: "aaa shortcut triggered", section: "shortcut", userId: context.userId })

    const channel = shortcut?.channel?.id
    let pm = { type: AskAnythingType.GLOBAL, isRefineFlow: true } // Default global command

    // for a specific message
    if (body.type === "message_action") {
      pm = {
        ...pm,
        channel,
        message: shortcut.message_ts,
        type: AskAnythingType.MESSAGE,
        thread: body.message.thread_ts || body.message.ts,
      }
    }

    const { userId } = context

    const { private_metadata } = await createMetaData({ userId, channel, pm })

    const { initialScope, initialTone } = getRefineInitialValues(JSON.parse(private_metadata))
    const updatedView = getRefineModal({ private_metadata, initialScope, initialTone })

    logger.info("", { message: "navigating to refine modal" })
    await client.views.open({ trigger_id: body.trigger_id, view: updatedView })
  } catch (e) {
    logger.warn("Error Occurred - aaa refineShortcut: ", e)
  }
}

module.exports = { refineTextView, refineAgainActionDispatch, clearRefineText, refineShortcut, refineCommand }

const { AllMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { performCommonExecution, getRefineInitialValues } = require("./askAnything")
const { aaaMetaRepository } = require("../repositories/aaa-meta.repository")
const { invokeAgainstTarget } = require("../services/langChain")
const { getRefineModal, getRefineResultModal } = require("../utils/blocks/askAnything/refineBlocks")
const requireText = require("require-text")
const SentryService = require("../services/sentry.service")
const { thinkingModal, goingBackModal } = require("../utils/blocks/askAnything/askAifredAnythingBlocks")
const refinePrompt = requireText("../assets/prompts/ask/refinePrompt1.txt", require)
const Mixpanel = require("../services/mixpanel.service")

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

async function refineAgainActionDispatch({ ack, body, client }) {
  try {
    await ack()
    const userId = body.user.id
    SentryService.captureEventWrapper({
      message: "Going back to change options",
      section: "action - refine - go back",
      userId,
    })
    Mixpanel.track("action - refine - go back", { message: "Going back to change options" })

    const { private_metadata, external_id } = body.view

    const pm = JSON.parse(private_metadata)
    const { initialScope, initialTone } = getRefineInitialValues({ userId, pm })

    const { refineText } = await aaaMetaRepository.get({ userId })
    const initialText = JSON.parse(refineText)
    await aaaMetaRepository.update({ userId }, { refineText: "" })

    const view = getRefineModal({ private_metadata, initialScope, initialTone, initialText })
    SentryService.captureMessage("navigating to refine modal")
    Mixpanel.track("navigating to refine modal")

    await client.views.update({
      external_id,
      view: goingBackModal,
    })

    await client.views.update({
      external_id: goingBackModal.external_id,
      view,
    })
  } catch (e) {
    console.log("\n\n Error Occurred - aaa - refineAgainActionDispatch: ", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa - refineAgainActionDispatch ${e}` })
    SentryService.captureException("Error Occurred - aaa - refineAgainActionDispatch", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function refineTextView({ ack, view, client, logger, context, body }) {
  try {
    SentryService.captureEventWrapper({ message: "Text sent to be Refined", section: "view", userId: body.user.id })
    Mixpanel.track("view", { message: "Text sent to be Refined" })

    const values = view.state.values
    const userId = body.user.id
    //     const refineText = " values.text_input_refine.plain_text_input_action.value"
    //     const refineText = values.text_input_refine.plain_text_input_action.value

    const refineText = JSON.stringify(values.rich_text_block.rich_text_input_action.rich_text_value.elements)
    const { value: refineStyle, text: refineStyleText } = extractValueAndText(values.style_selection.scope.selected_option)
    const { value: refineTone, text: refineToneText } = extractValueAndText(values.tone_selection.tone.selected_option)

    const pm = JSON.parse(view.private_metadata)
    pm.aaaMeta.refine = JSON.stringify({ refineStyle, refineTone })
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

    const { elements } = (await getRefineResponse({ refineStyleText, refineToneText, refineText })) ?? []
    const updatedView = getRefineResultModal({ elements, private_metadata, channelName })

    SentryService.captureMessage("navigating to refine result modal")
    Mixpanel.track("navigating to refine result modal")

    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    logger.warn("Error Occurred - aaa - refineTextView: ", e)
    SentryService.captureException("Error Occurred - aaa - refineTextView:", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa - refineTextView:  ${e}` })
  }
}

/**
 * @param {string} private_metadata
 * @returns {Promise<object[]>}
 */
async function getRefineResponse({ refineStyleText, refineToneText, refineText }) {
  const response = await invokeAgainstTarget(refinePrompt, { refineStyle: refineStyleText, refineTone: refineToneText, refineText })
  //   response = await replaceIdsWithNames(response, client)

  const res = response.match(/{.*}/s)?.[0] || null

  const json = JSON.parse(res)

  return json
}

module.exports = { refineTextView, refineAgainActionDispatch, clearRefineText }

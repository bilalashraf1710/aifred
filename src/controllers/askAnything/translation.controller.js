const { getFreeTextBlock, getTranslateResultModal, getSelectLanguageModal } = require("../../utils/blocks/askAnything/translateBlocks")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getCurrentSlackTimestamp } = require("../../utils/slack")
const { AskAnythingType, MessageContext } = require("../../utils/enums/askAnything.enum")
const { dynamoDB } = require("../../services/dynamo.service")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { createRichText, getOuterElement, updateView } = require("../../utils/askAifredAnything/index")
const { showThinkingModalAndUpdateContext, performCommonExecution } = require(".")
const requireText = require("require-text")
const SentryService = require("../../services/sentry.service")
const translatePrompt = requireText("../../assets/prompts/ask/translatePrompt.txt", require)
const Mixpanel = require("../../services/mixpanel.service")

const goBackFromTranslationResult = async ({ ack, body, client }) => {
  try {
    await ack()
    Mixpanel.track("action - translation - go back", { message: "going back to select language modal" })
    SentryService.captureEventWrapper({
      message: "going back to select language modal",
      section: "action - translation - go back",
      userId: body.user.id,
    })
    const pm = JSON.parse(body.view.private_metadata)
    let view
    if (pm.isFreeText) view = getFreeTextBlock(pm.freeText, body.view.private_metadata, pm.language || pm.metaLanguage)
    else view = getSelectLanguageModal(body.view.private_metadata)

    Mixpanel.track("navigating to language select modal")
    SentryService.captureMessage("navigating to language select modal")
    await client.views.update({ external_id: body.view.external_id, view })
  } catch (e) {
    console.log("\n\n Error Occurred - aaa - goBackFromTranslationResult: ", e)
    SentryService.captureException(" Error Occurred - aaa - goBackFromTranslationResult:", e)
    Mixpanel.track("Error", { message: ` Error Occurred - aaa - goBackFromTranslationResult:  ${e}` })
  }
}

async function translationFreeTextActionDispatch({ ack, client, body }) {
  try {
    await ack()
    Mixpanel.track("action -  translation - free text button", { message: "free text translation button clicked" })
    SentryService.captureEventWrapper({
      message: "free text translation button clicked",
      section: "action -  translation - free text button",
      userId: body.user.id,
    })
    const channel = body?.view?.state?.values?.channel_select?.channel_select_action?.selected_conversation

    const pm = JSON.parse(body?.view?.private_metadata || "{}")
    const freeText = pm.freeText || " "
    const private_metadata = JSON.stringify({ ...pm, isFreeText: true, channel })

    const view = getFreeTextBlock(freeText, private_metadata, pm.metaLanguage)

    Mixpanel.track("navigating to free text modal")
    SentryService.captureMessage("navigating to free text modal")
    await client.views.update({ view_id: body.view.id, hash: body.view.hash, view })
  } catch (e) {
    console.log("\n\n Error Occurred - aaa - translationFreeTextActionDispatch:", e)
    SentryService.captureException("Error Occurred - aaa - translationFreeTextActionDispatch:", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa - translationFreeTextActionDispatch:  ${e}` })
  }
}

async function translationFreeTextSubmissionHandler({ view, ack, body, client, context }) {
  try {
    Mixpanel.track("view translation - free text result", { message: "free text sent to be translated" })
    SentryService.captureEventWrapper({
      message: "free text sent to be translated",
      section: "view translation - free text result",
      userId: body.user.id,
    })
    const values = view.state.values
    const text = values.free_text?.plain_text_input_action?.value
    const language = values.language_to.language_to_select.selected_option.text.text

    const ts = getCurrentSlackTimestamp()
    const pm = JSON.parse(view?.private_metadata)
    pm.freeText = text
    pm.language = language

    const external_id = await showThinkingModalAndUpdateContext({
      ack,
      userId: body.user.id,
      metaPayload: { language },
    })
    const messageContext = [{ user: "User", type: AskAnythingType.MESSAGE, ts, text, team: "0", thread_ts: getCurrentSlackTimestamp() }]
    const translation = await invokeAgainstTarget(translatePrompt, { context: messageContext, input: language })
    const newTranslation = translation.split("\n").filter((t) => t.length > 0)
    const elements = newTranslation.map((text) => createRichText(text))

    await dynamoDB.putItem("Responses-dev", { ts, userId: body.user.id, response: JSON.stringify(elements) })

    Mixpanel.track("navigating to translation result modal")
    SentryService.captureMessage("navigating to translation result modal")
    await updateView({ client, external_id, private_metadata: pm, elements, token: context.userToken })
  } catch (e) {
    console.log("\n\n Error Occurred - aaa - translationFreeTextSubmissionHandler:", e)
    SentryService.captureException("Error Occurred - aaa - translationFreeTextSubmissionHandler:", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa - translationFreeTextSubmissionHandler:  ${e}` })
  }
}

async function generateTranslationResults({ view, ack, body, client, context }) {
  try {
    Mixpanel.track("view - translation - result", { message: "Language selected and data sent to be translated" })
    SentryService.captureEventWrapper({
      message: "Language selected and data sent to be translated",
      section: "view - translation - result",
      userId: body.user.id,
    })
    const pm = JSON.parse(view.private_metadata)

    if (pm.isFreeText) {
      await translationFreeTextSubmissionHandler({ view, ack, body, client, context })
      return
    }
    const language = view.state.values.language_to.language_to_select.selected_option.text.text
    pm.language = language

    const { channelName, external_id } = await performCommonExecution({
      ack,
      client,
      token: context.userToken,
      userId: body.user.id,
      pm,
      metaPayload: { language, messageContext: pm.messageContext || "" },
    })

    const private_metadata = JSON.stringify(pm)
    const elements = (await getTranslateResponse(client, context.userToken, pm)) ?? []

    const updatedView = getTranslateResultModal(elements, private_metadata, pm.selectedOption, channelName)

    Mixpanel.track("navigating to translation result modal")
    SentryService.captureMessage("navigating to translation result modal")
    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    console.log("\n\n Error Occurred - aaa - generateTranslationResults: ", e)
    SentryService.captureException(" Error Occurred - aaa - generateTranslationResults: ", e)
    Mixpanel.track("Error", { message: ` Error Occurred - aaa - generateTranslationResults:   ${e}` })
  }
}

// ---------- HELPER FUNCTIONS ----------

async function getTranslateResponse(client, token, private_metadata) {
  const result = await getMessagesFromContext({ client, token, private_metadata })
  if (!result) {
    const message = getEmptyMessageFromContext(private_metadata.messageContext)
    return [createRichText(message)]
  }

  let elements = []
  if (Array.isArray(result[0])) {
    const outerPromises = []
    const innerPromises = []
    result.forEach((r) => {
      // r[0] is outer
      outerPromises.push(invokeAgainstTarget(translatePrompt, { context: [r[0]], input: private_metadata.language }))

      //rest is inner
      innerPromises.push(
        r[1]?.map((element) => invokeAgainstTarget(translatePrompt, { context: [element], input: private_metadata.language })) || []
      )
    })

    const outerTranslation = await Promise.all(outerPromises)
    for (let i = 0; i < innerPromises.length; i++) {
      const innerTranslation = await Promise.all(innerPromises[i])
      //       outerTranslation[i] = await replaceIdsWithNames(outerTranslation[i], client)
      //       innerTranslation = innerTranslation.map((translation) => replaceIdsWithNames(translation, client))
      //       innerTranslation = await Promise.all(innerTranslation)

      elements = createElements({ outerText: outerTranslation[i], innerTranslation, elements, count: 0 })
    }
    return elements
  } else {
    // shortcut --- [0] is the outer message
    const promises = result[1]?.map((r) => invokeAgainstTarget(translatePrompt, { context: [r], input: private_metadata.language })) || []
    promises.unshift(invokeAgainstTarget(translatePrompt, { context: [result[0]], input: private_metadata.language }))

    const innerTranslation = await Promise.all(promises)
    //     innerTranslation = innerTranslation.map((translation) => replaceIdsWithNames(translation, client))
    //     innerTranslation = await Promise.all(innerTranslation)
    return createElements({ outerText: innerTranslation[0], innerTranslation, elements, count: 1 })
  }
}

const createElements = ({ outerText, innerTranslation, elements, count }) => {
  const outerElement = getOuterElement(`${outerText}\n`)[0]
  const innerElement = createInnerElementsForTranslation(innerTranslation, count)

  elements.push(outerElement, { type: "rich_text_list", elements: innerElement, indent: 1, style: "bullet" })
  return elements
}

const createInnerElementsForTranslation = (translation, count) => {
  let innerElement = []
  for (let i = count; i < translation.length; i++) {
    innerElement.push(createRichText(translation[i]))
  }
  return innerElement
}

module.exports = {
  translationFreeTextActionDispatch,
  translationFreeTextSubmissionHandler,
  generateTranslationResults,
  MessageContext,
  goBackFromTranslationResult,
}

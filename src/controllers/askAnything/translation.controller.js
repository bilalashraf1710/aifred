const { getFreeTextBlock, getTranslateResultModal, getSelectLanguageModal } = require("../../utils/blocks/askAnything/translateBlocks")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getCurrentSlackTimestamp, getText } = require("../../utils/slack")
const { AskAnythingType, MessageContext } = require("../../utils/enums/askAnything.enum")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { createRichText, getOuterElement, updateView } = require("../../utils/askAifredAnything/index")
const { showThinkingModalAndUpdateContext, performCommonExecution } = require(".")
const requireText = require("require-text")
const { LOGGER_ACTION, LOGGER_INVOKER, LOGGER_STEP } = require("../../utils/enums/customLogger.enum")
const translatePrompt = requireText("../../assets/prompts/ask/translatePrompt.txt", require)

const goBackFromTranslationResult = async ({ ack, body, client, logger, context }) => {
  try {
    await ack()
    const { teamId, userId } = context
    const pm = JSON.parse(body.view.private_metadata)

    logger.info("", {
      message: "going back to select language modal",
      section: " action",
      userId,
    })

    logger.logEvent({
      event: "alfredTranslate",
      operationId: pm.operationId,
      teamId,
      distinct_id: userId,
      functionName: "goBackFromTranslationResult",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.BACK,
      step: LOGGER_STEP.RESPONSE,
    })

    let view
    if (pm.isFreeText) view = getFreeTextBlock(pm.freeText, body.view.private_metadata, pm.language || pm.metaLanguage)
    else view = getSelectLanguageModal(body.view.private_metadata)

    logger.info("", { message: "navigating to language select modal" })

    await client.views.update({ external_id: body.view.external_id, view })
  } catch (e) {
    logger.error("\n\n Error Occurred - aaa - goBackFromTranslationResult: ", e)
  }
}

async function translationFreeTextActionDispatch({ ack, client, body, logger, context }) {
  try {
    await ack()
    const { teamId, userId } = context
    logger.info("", {
      message: "free text translation button clicked",
      section: "action",
      userId,
    })
    const pm = JSON.parse(body?.view?.private_metadata || "{}")

    logger.logEvent({
      event: "alfredTranslate",
      teamId,
      operationId: pm.operationId,
      distinct_id: userId,
      functionName: "translationFreeTextActionDispatch",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.FREE_TEXT,
      step: LOGGER_STEP.CONTEXT,
    })

    const channel = body?.view?.state?.values?.channel_select?.channel_select_action?.selected_conversation

    const freeText = pm.freeText || " "
    const private_metadata = JSON.stringify({ ...pm, isFreeText: true, channel })

    const view = getFreeTextBlock(freeText, private_metadata, pm.metaLanguage)

    logger.info("", { message: "navigating to free text modal" })

    await client.views.update({ view_id: body.view.id, hash: body.view.hash, view })
  } catch (e) {
    logger.error("\n\n Error Occurred - aaa - translationFreeTextActionDispatch:", e)
  }
}

async function translationFreeTextSubmissionHandler({ view, ack, client, logger, context }) {
  try {
    const { userId, teamId } = context
    logger.info("", {
      message: "free text sent to be translated",
      section: "view",
      userId,
    })

    const values = view.state.values
    const text = values.free_text?.plain_text_input_action?.value
    const language = values.language_to.language_to_select.selected_option.text.text

    const pm = JSON.parse(view?.private_metadata)

    logger.logEvent({
      event: "alfredTranslate",
      teamId,
      operationId: pm.operationId,
      distinct_id: userId,
      functionName: "translationFreeTextSubmissionHandler",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.EXECUTE,
      step: LOGGER_STEP.REQUEST,
      params: { language, source: LOGGER_ACTION.FREE_TEXT, freeText: text },
    })

    const ts = getCurrentSlackTimestamp()
    pm.freeText = text
    pm.language = language

    const external_id = await showThinkingModalAndUpdateContext({
      ack,
      userId,
      metaPayload: { language },
    })
    const messageContext = [{ user: "User", type: AskAnythingType.MESSAGE, ts, text, team: "0", thread_ts: getCurrentSlackTimestamp() }]
    const translation = await invokeAgainstTarget(translatePrompt, { context: messageContext, input: language })
    const newTranslation = translation.split("\n").filter((t) => t.length > 0)
    const elements = newTranslation.map((text) => createRichText(text))

    logger.info("", { message: "navigating to translation result modal" })

    await updateView({ client, external_id, private_metadata: pm, elements })
  } catch (e) {
    logger.error("\n\n Error Occurred - aaa - translationFreeTextSubmissionHandler:", e)
  }
}

async function generateTranslationResults({ view, ack, body, client, context, logger }) {
  try {
    const { teamId, userId } = context

    logger.info("", {
      message: "Language selected and data sent to be translated",
      section: "view",
      userId,
    })

    const pm = JSON.parse(view.private_metadata)

    if (pm.isFreeText) {
      await translationFreeTextSubmissionHandler({ view, ack, body, client, logger })
      return
    }
    const language = view.state.values.language_to.language_to_select.selected_option.text.text
    pm.language = language

    logger.logEvent({
      event: "alfredTranslate",
      teamId,
      distinct_id: userId,
      operationId: pm.operationId,
      functionName: "generateTranslationResults",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.EXECUTE,
      step: LOGGER_STEP.REQUEST,
      params: { language },
    })

    const { external_id } = await performCommonExecution({
      ack,
      userId,
      pm,
      metaPayload: { language, messageContext: pm.messageContext || "" },
    })

    const private_metadata = JSON.stringify(pm)
    const elements = (await getTranslateResponse(client, context.userToken, pm)) ?? []

    const updatedView = getTranslateResultModal(elements, private_metadata, pm.selectedOption)

    logger.info("", { message: "navigating to translation result modal" })

    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    logger.error("\n\n Error Occurred - aaa - generateTranslationResults: ", e)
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
      //if any message's text is a space then we need to get text from its blocks
      if (r[0]?.text === " ") r[0].text = r[0]?.blocks?.reduce((text, b) => text + getText(b?.elements), "")

      outerPromises.push(invokeAgainstTarget(translatePrompt, { context: [r[0]], input: private_metadata.language }))
      //rest is inner

      innerPromises.push(
        r[1]?.map((element) => {
          //if any message's text is a space then we need to get text from its blocks
          if (element?.text === " ") element.text = element?.blocks?.reduce((text, b) => text + getText(b?.elements), "")
          return invokeAgainstTarget(translatePrompt, { context: [element], input: private_metadata.language })
        }) || []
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

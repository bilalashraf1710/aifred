const { AllMiddlewareArgs, SlackActionMiddlewareArgs } = require("@slack/bolt")
const { chatMessageBlock } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getAskModal, getAskResultModal } = require("../../utils/blocks/askAnything/askBlocks")
const { getMessagesFromContext } = require("../../services/message.service")
const { createRichText } = require("../../utils/askAifredAnything/index")
const { performCommonExecution } = require(".")
const requireText = require("require-text")
const { LOGGER_STEP, LOGGER_ACTION, LOGGER_INVOKER } = require("../../utils/enums/customLogger.enum")
const askInAskAnythingPrompt = requireText("../../assets/prompts/ask/askPrompt.txt", require)

async function askFlowSubmission({ ack, view, client, logger, context }) {
  try {
    const { userId, teamId } = context
    logger.info("", {
      message: "Question sent to be answered",
      section: "view",
      userId,
    })
    const pm = JSON.parse(view.private_metadata)
    const question = view.state.values.question_input.question_input_action.value
    pm.question = question

    logger.logEvent({
      event: "alfredAsk",
      operationId: pm.operationId,
      teamId,
      distinct_id: userId,
      functionName: "askFlowSubmission",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.EXECUTE,
      step: LOGGER_STEP.REQUEST,
      params: { question },
    })

    const { external_id } = await performCommonExecution({
      ack,
      userId,
      pm,
      metaPayload: { messageContext: pm.messageContext || "" },
    })

    const private_metadata = JSON.stringify(pm)
    const elements = (await getAskResponse(client, context.userToken, private_metadata)) ?? []

    const updatedView = getAskResultModal(elements, private_metadata, pm.selectedOption)

    logger.info("", { message: "navigating to ask result modal" })

    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    logger.error("Error Occurred - aaa - askFlowSubmission: ", e)
  }
}

async function getAskResponse(client, token, private_metadata) {
  const pm = JSON.parse(private_metadata)

  const result = (await getMessagesFromContext({ client, token, private_metadata: pm })) || []

  const messages = result?.flat(2)
  let response = await invokeAgainstTarget(askInAskAnythingPrompt, { context: messages, input: pm.question })
  //   response = await replaceIdsWithNames(response, client)
  return response.split("\n").map((res) => createRichText(`${res}\n`))
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} param
 */
const askAgainActionDispatch = async ({ ack, body, client, logger, context }) => {
  try {
    await ack()

    const { private_metadata } = body.view
    const pm = JSON.parse(private_metadata)
    const { userId, teamId } = context

    logger.info("", {
      message: "going back to ask question once again",
      section: "action",
      userId,
    })

    logger.logEvent({
      event: "alfredAsk",
      operationId: pm.operationId,
      teamId,
      distinct_id: userId,
      functionName: "askAgainActionDispatch",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.BACK,
      step: LOGGER_STEP.RESPONSE,
    })

    const view = getAskModal(private_metadata, pm.question)

    logger.info("", { message: "navigating to ask  modal" })

    await client.views.update({ external_id: body.view.external_id, view })
  } catch (e) {
    logger.error("\n\n Error Occurred - aaa -  askAgainActionDispatch: ", e)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} param
 */
async function askChatActionDispatch({ ack, client, logger, context, body }) {
  try {
    await ack()
    const { userId, teamId } = context
    logger.info("", {
      message: "Let's chat button clicked in Ask flow",
      section: "action",
      userId,
    })

    const pm = JSON.parse(body.view.private_metadata)
    logger.logEvent({
      event: "alfredAsk",
      operationId: pm.operationId,
      teamId,
      distinct_id: userId,
      functionName: "askChatActionDispatch",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.CHAT,
      step: LOGGER_STEP.REQUEST,
    })

    logger.info("", { message: "posting an ephemeral message to initiate chat" })

    await client.chat.postEphemeral({
      user: userId,
      blocks: [chatMessageBlock],
      channel: userId,
      text: chatMessageBlock.text.text,
    })
  } catch (e) {
    logger.error(" Error Occurred - aaa - askChatActionDispatch: ", e)
  }
}

module.exports = {
  askFlowSubmission,
  askChatActionDispatch,
  askAgainActionDispatch,
}

const { AllMiddlewareArgs, SlackActionMiddlewareArgs } = require("@slack/bolt")
const { chatMessageBlock } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getAskModal, getAskResultModal } = require("../../utils/blocks/askAnything/askBlocks")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { createRichText } = require("../../utils/askAifredAnything/index")
const { performCommonExecution } = require(".")
const requireText = require("require-text")
const SentryService = require("../../services/sentry.service")
const askInAskAnythingPrompt = requireText("../../assets/prompts/ask/askPrompt.txt", require)
const Mixpanel = require("../../services/mixpanel.service")

async function askFlowSubmission({ ack, view, client, logger, context, body }) {
  try {
    Mixpanel.track("view - ask - result", { message: "Question sent to be answered" })
    SentryService.captureEventWrapper({
      message: "Question sent to be answered",
      section: "view - ask - result",
      userId: body.user.id,
    })
    const question = view.state.values.question_input.question_input_action.value

    const pm = JSON.parse(view.private_metadata)
    pm.question = question

    const { external_id } = await performCommonExecution({
      ack,
      client,
      token: context.userToken,
      userId: body.user.id,
      pm,
      metaPayload: { messageContext: pm.messageContext || "" },
    })

    const private_metadata = JSON.stringify(pm)
    const elements = (await getAskResponse(client, context.userToken, private_metadata)) ?? []

    const updatedView = getAskResultModal(elements, private_metadata, pm.selectedOption)

    Mixpanel.track("navigating to ask result modal")
    SentryService.captureMessage("navigating to ask result modal")
    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    logger.warn("Error Occurred - aaa - askFlowSubmission: ", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa - askFlowSubmission:  ${e}` })
    SentryService.captureException("Error Occurred - aaa - askFlowSubmission: ", e)
  }
}

async function getAskResponse(client, token, private_metadata) {
  const pm = JSON.parse(private_metadata)

  const result = await getMessagesFromContext({ client, token, private_metadata: pm })
  if (!result) {
    const message = getEmptyMessageFromContext(pm.messageContext)
    return [createRichText(message)]
  }

  const messages = result.flat(2)
  let response = await invokeAgainstTarget(askInAskAnythingPrompt, { context: messages, input: pm.question })
  //   response = await replaceIdsWithNames(response, client)
  return response.split("\n").map((res) => createRichText(`${res}\n`))
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} param
 */
const askAgainActionDispatch = async ({ ack, body, client }) => {
  try {
    await ack()
    Mixpanel.track("action - ask - go back", { message: "going back to ask question once again" })
    SentryService.captureEventWrapper({
      message: "going back to ask question once again",
      section: "action - ask - go back",
      userId: body.user.id,
    })
    const { private_metadata } = body.view
    const pm = JSON.parse(private_metadata)

    const view = getAskModal(private_metadata, pm.question)

    Mixpanel.track("navigating to ask  modal")
    SentryService.captureMessage("navigating to ask  modal")
    await client.views.update({ external_id: body.view.external_id, view })
  } catch (e) {
    console.log("\n\n Error Occurred - aaa -  askAgainActionDispatch: ", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa -  askAgainActionDispatch:  ${e}` })
    SentryService.captureException("Error Occurred - aaa -  askAgainActionDispatch: ", e)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} param
 */
async function askChatActionDispatch({ ack, body, client }) {
  try {
    await ack()
    Mixpanel.track("action - ask - let's chat ", { message: "Let's chat button clicked in Ask flow" })
    SentryService.captureEventWrapper({
      message: "Let's chat button clicked in Ask flow",
      section: "action - ask - let's chat ",
      userId: body.user.id,
    })
    const userId = body.user.id

    Mixpanel.track("posting an ephemeral message to initiate chat")
    SentryService.captureMessage("posting an ephemeral message to initiate chat")
    await client.chat.postEphemeral({ user: userId, blocks: [chatMessageBlock], channel: userId })
  } catch (e) {
    console.log(" Error Occurred - aaa - askChatActionDispatch: ", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa - askChatActionDispatch:  ${e}` })
    SentryService.captureException("Error Occurred - aaa - askChatActionDispatch: ", e)
  }
}

module.exports = {
  askFlowSubmission,
  askChatActionDispatch,
  askAgainActionDispatch,
}

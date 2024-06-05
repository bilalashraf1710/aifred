const { AllMiddlewareArgs, SlackActionMiddlewareArgs } = require("@slack/bolt")
const { chatMessageBlock, getAskAifredAnswerModal } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getAskModal } = require("../../utils/blocks/askAnything/askBlocks")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { createRichText } = require("../../utils/askAifredAnything/index")
const { performCommonExecution, replaceIdsWithNames } = require(".")
const requireText = require("require-text")
const askInAskAnythingPrompt = requireText("../../assets/prompts/ask/askPrompt.txt", require)

async function askFlowSubmission({ ack, view, client, logger, context, body }) {
  try {
    const question = view.state.values.question_input.question_input_action.value

    const pm = JSON.parse(view.private_metadata)
    pm.question = question

    const { channelName, external_id } = await performCommonExecution({
      ack,
      client,
      token: context.userToken,
      userId: body.user.id,
      pm,
      metaPayload: { messageContext: pm.messageContext || "" },
    })

    const private_metadata = JSON.stringify(pm)
    const elements = (await getAskResponse(client, context.userToken, private_metadata)) ?? []

    const updatedView = getAskAifredAnswerModal(elements, private_metadata, pm.selectedOption, channelName)
    await client.views.update({ external_id, view: updatedView })
  } catch (error) {
    logger.warn("elaborateOptionsView - Error: ", error)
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
  response = await replaceIdsWithNames(response, client)
  return response.split("\n").map((res) => createRichText(`${res}\n`))
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} param
 */
const askAgainActionDispatch = async ({ ack, body, client }) => {
  try {
    await ack()
    const { private_metadata } = body.view
    const pm = JSON.parse(private_metadata)

    const view = getAskModal(private_metadata, pm.question)
    await client.views.update({ external_id: "aaa_result_modal_e", view })
  } catch (error) {
    console.log("askAgainActionDispatch - Error: ", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} param
 */
async function askChatActionDispatch({ ack, body, client }) {
  try {
    await ack()
    const userId = body.user.id

    await client.chat.postEphemeral({ user: userId, blocks: [chatMessageBlock], channel: userId })
  } catch (error) {
    console.log("askChatActionDispatch - Error: ", error)
  }
}

module.exports = {
  askFlowSubmission,
  askChatActionDispatch,
  askAgainActionDispatch,
}

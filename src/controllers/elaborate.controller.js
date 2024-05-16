const { AllMiddlewareArgs, SlackActionMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { getAskAifredAnswerModal, getThinkingModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../services/message.service")
const { ElaboratePrompts } = require("../utils/prompts/elaborate.prompts")
const { invokeAgainstTarget } = require("../services/langChain")
const { getAskModal } = require("../utils/blocks/askBlocks")
const { createZeroMessageSection } = require("../utils/askAifredAnything")
const { getElaborateOptionsModal } = require("../utils/blocks/askAnything/elaborateBlocks")

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function elaborateOptionsView({ ack, view, client, logger, context }) {
  try {
    const thinkingView = getThinkingModal()
    await ack({ response_action: "update", view: thinkingView })

    const option = view.state.values["MOUpc"].elaborate_option_select.selected_option.value

    const pm = JSON.parse(view.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, elaborateOption: option })

    const elaborate = {
      title: "Voilà, My Explanation",
      header: "Elaborated Text",
      description: "This is the elaborated text, I hope that it helps you understand better.",
    }

    console.log(private_metadata)
    const elements = (await getElaborateResponse(client, context.userToken, private_metadata)) ?? []

    const updatedView = getAskAifredAnswerModal(elements, private_metadata, pm.selectedOption)
    await client.views.update({ external_id: thinkingView.external_id, view: updatedView })
  } catch (error) {
    logger.warn("elaborateOptionsView - Error: ", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} view
 */
async function elaborateAgainAction({ ack, client, logger, body }) {
  try {
    // const pm = JSON.parse(body.view.private_metadata)
    const private_metadata = body.view.private_metadata
    //JSON.stringify({ ...pm, elaborateOption: option })
    await ack({ response_action: "update", view: getElaborateOptionsModal(private_metadata) })
  } catch (error) {
    logger.warn("elaborateAgainAction - Error: ", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} view
 */
async function elaborateAskQuestionAction({ ack, view, logger }) {
  try {
    const pm = JSON.parse(view.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, selectedOption: "ask", elaborateOption: undefined })

    const askView = getAskModal({ private_metadata })
    await ack({ response_action: "update", view: askView })
  } catch (error) {
    logger.warn("elaborateAskQuestion - Error: ", error)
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
    return [createZeroMessageSection(message)]
  }

  let messages = result.flat(2)
  console.log("messages: ", messages)

  /** @type { keyof ElaboratePrompts } */
  const promptType = pm.elaborateOption
  const elaboratePrompt = ElaboratePrompts[promptType]

  const response = await invokeAgainstTarget({ text: "" }, messages, "Elaborate", elaboratePrompt.prompt)
  console.log("response: ", response.split("\n").length)

  return response.split("\n").map((res) => createZeroMessageSection(` • ${res}\n`))
}

module.exports = {
  optionsView: elaborateOptionsView,
  againAction: elaborateAgainAction,
  askQuestionAction: elaborateAskQuestionAction,
}

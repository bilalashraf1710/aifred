const { AllMiddlewareArgs, SlackActionMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { getAskAifredAnswerModal, getThinkingModal } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { ElaboratePrompts } = require("../../utils/prompts/elaborate.prompts")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getAskModal } = require("../../utils/blocks/askAnything/askBlocks")
const { createZeroMessageSection } = require("../../utils/askAifredAnything")
const { getElaborateOptionsModal } = require("../../utils/blocks/askAnything/elaborateBlocks")
const { performCommonExecution } = require(".")

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function elaborateOptionsView({ ack, view, client, logger, context, body }) {
  try {
    const pm = JSON.parse(view.private_metadata)

    const { channelName, external_id } = await performCommonExecution({
      ack,
      client,
      token: context.userToken,
      userId: body.user.id,
      pm,
      metaPayload: { messageContext: pm.messageContext || "" },
    })

    const option = view.state.values.elaborate_options.elaborate_option_select.selected_option.value

    const private_metadata = JSON.stringify({ ...pm, elaborateOption: option })

    const elaborate = {
      title: "Voilà, My Explanation",
      header: "Elaborated Text",
      description: "This is the elaborated text, I hope that it helps you understand better.",
    }

    const elements = (await getElaborateResponse(client, context.userToken, private_metadata)) ?? []

    const updatedView = getAskAifredAnswerModal(elements, private_metadata, pm.selectedOption, channelName)
    await client.views.update({ external_id, view: updatedView })
  } catch (error) {
    logger.warn("elaborateOptionsView - Error: ", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function elaborateAgainAction({ ack, client, logger, body }) {
  try {
    await ack()
    const private_metadata = body.view.private_metadata

    const view = getElaborateOptionsModal(private_metadata)
    await client.views.update({ external_id: body.view.external_id, view })
  } catch (error) {
    logger.warn("elaborateAgainAction - Error: ", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function elaborateAskQuestionAction({ ack, client, body, logger }) {
  try {
    await ack()
    const pm = JSON.parse(body.view.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, selectedOption: "ask", elaborateOption: undefined })

    const view = getAskModal({ private_metadata })
    await client.views.update({ external_id: body.view.external_id, view })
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

  /** @type {keyof ElaboratePrompts} */
  const promptType = pm.elaborateOption
  const { prompt, config } = ElaboratePrompts[promptType] ?? {}

  const response = await invokeAgainstTarget({ text: "" }, messages, "Elaborate", prompt, config)

  return response.split("\n").map((res) => createZeroMessageSection(`${res}\n`))
}

module.exports = {
  optionsView: elaborateOptionsView,
  againAction: elaborateAgainAction,
  askQuestionAction: elaborateAskQuestionAction,
}

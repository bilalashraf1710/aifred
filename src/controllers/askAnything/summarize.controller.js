const { performCommonExecution } = require(".")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { createZeroMessageSection } = require("../../utils/askAifredAnything")
const { getAskAifredAnswerModal } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { getSummarizeBlock } = require("../../utils/blocks/askAnything/summarizeBlocks")
const { SummaryPrompts } = require("../../utils/prompts/summary.prompts")

const getSummarizeResponse = async ({ client, token, pm, view }) => {
  const selectedOption = view.state.values.summarize_options.summary_style.selected_option.value

  const isDateIncluded = view.state.values.date_checkbox.additional_options.selected_options.length > 0 ? "Yes" : "No"

  const result = await getMessagesFromContext({ client, token, private_metadata: pm })
  if (!result) {
    const message = getEmptyMessageFromContext(pm.messageContext)
    return [createZeroMessageSection(message)]
  }
  pm.summaryType = selectedOption
  const { prompt, config } = SummaryPrompts[selectedOption] ?? {}

  const messages = result.flat(2)
  const response = await invokeAgainstTarget(prompt, { context: messages, input: isDateIncluded }, config)

  return response.split("\n").map((res) => createZeroMessageSection(`${res}\n`)) ?? []
}

const summarizeSubmissionHandler = async ({ ack, view, client, context, body }) => {
  const private_metadata = view.private_metadata
  const pm = JSON.parse(private_metadata)
  const token = context.userToken

  const { channelName, external_id } = await performCommonExecution({
    ack,
    client,
    token,
    userId: body.user.id,
    pm,
    metaPayload: { messageContext: pm.messageContext },
  })

  const elements = await getSummarizeResponse({ client, token, pm, view })

  const updatedView = getAskAifredAnswerModal(elements, private_metadata, pm.selectedOption, channelName)
  await client.views.update({ external_id, view: updatedView })
}

const changeSummaryStyleHandler = async ({ ack, body, client }) => {
  await ack()
  await client.views.update({
    external_id: body.view.external_id,
    view: getSummarizeBlock(body.view.private_metadata),
  })
}

module.exports = { summarizeSubmissionHandler, changeSummaryStyleHandler }

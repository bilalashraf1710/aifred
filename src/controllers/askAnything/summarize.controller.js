const { performCommonExecution } = require(".")
const { aaaMetaRepository } = require("../../repositories/aaa-meta.repository")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { createRichText } = require("../../utils/askAifredAnything")
const { getSummarizeBlock, getSummaryResultModal } = require("../../utils/blocks/askAnything/summarizeBlocks")
const { SummaryPrompts } = require("../../utils/prompts/summary.prompts")

const getSummarizeResponse = async ({ client, token, pm, summaryType, isDateIncluded }) => {
  const result = await getMessagesFromContext({ client, token, private_metadata: pm })
  if (!result) {
    const message = getEmptyMessageFromContext(pm.messageContext)
    return [createRichText(message)]
  }

  const { prompt, config } = SummaryPrompts[summaryType] ?? {}

  const messages = result.flat(2)
  const response = await invokeAgainstTarget(prompt, { context: messages, input: isDateIncluded }, config)
  //   response = await replaceIdsWithNames(response, client)

  return response.split("\n").map((res) => createRichText(`${res}\n`)) ?? []
}

const summarizeSubmissionHandler = async ({ ack, view, client, context, body }) => {
  const pm = JSON.parse(view.private_metadata)
  const token = context.userToken

  const summaryType = view.state.values.summarize_options.summary_style.selected_option.value
  const isDateIncluded = view.state.values.date_checkbox.additional_options.selected_options.length > 0 ? "Yes" : "No"

  const summaryData = { summaryType, isDateIncluded }
  pm.aaaMeta.summary = JSON.stringify(summaryData)
  const { external_id } = await performCommonExecution({
    ack,
    client,
    token,
    userId: body.user.id,
    pm,
    metaPayload: { messageContext: pm.messageContext, summary: JSON.stringify(summaryData) },
  })

  const elements = await getSummarizeResponse({ client, token, pm, summaryType, isDateIncluded })

  const updatedView = getSummaryResultModal(elements, JSON.stringify(pm))
  await client.views.update({ external_id, view: updatedView })
}

const changeSummaryStyleHandler = async ({ ack, body, client }) => {
  await ack()

  const aaaMeta = await aaaMetaRepository.get({ userId: body.user.id })
  const private_metadata = body.view.private_metadata
  const pm = JSON.parse(private_metadata)
  const previousSummarizeData = JSON.parse(pm.aaaMeta.summary)
  const view = getSummarizeBlock(private_metadata, previousSummarizeData?.summaryType, previousSummarizeData?.isDateIncluded)
  await client.views.update({
    external_id: body.view.external_id,
    view,
  })
}

module.exports = { summarizeSubmissionHandler, changeSummaryStyleHandler }

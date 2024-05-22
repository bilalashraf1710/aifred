const { aaaMetaRepository } = require("../../repositories/aaa-meta.repository")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { createZeroMessageSection } = require("../../utils/askAifredAnything")
const { getAskAifredAnswerModal, getThinkingModal } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { getSummarizeBlock } = require("../../utils/blocks/askAnything/summarizeBlocks")

const summarizeSubmissionHandler = async ({ ack, view, client, context, body }) => {
  const thinkingView = getThinkingModal()

  await ack({ response_action: "update", view: thinkingView })

  const private_metadata = view.private_metadata
  const pm = JSON.parse(private_metadata)

  //   const { channelName, external_id } = await performCommonExecution({ ack, client, token: context.userToken, userId: body.user.id, pm })
  await aaaMetaRepository.update({ userId: body.user.id }, { messageContext: pm.messageContext })

  const selectedOption = view.state.values.summarize_options.summary_style.selected_option.value
  const summaryType = selectedOption === "tldr" ? "SummaryTLDR" : selectedOption === "bullet_points" ? "SummaryPoints" : "SummaryStory"

  const isDateIncluded = view.state.values.date_checkbox.additional_options.selected_options.length > 0
  console.log("\n\n\nprivate_metadata: ", private_metadata)

  const result = await getMessagesFromContext({ client, token: context.userToken, private_metadata: pm })
  let elements
  if (!result) {
    const message = getEmptyMessageFromContext(pm.messageContext)
    elements = [createZeroMessageSection(message)]
  } else {
    let messages = result.flat(2)
    const response = await invokeAgainstTarget({ text: "" }, messages, summaryType, isDateIncluded ? "Yes" : "No")

    elements = response.split("\n").map((res) => createZeroMessageSection(`${res}\n`)) ?? []
  }

  const channelInfo = await client.conversations.info({ token: context.userToken, channel: pm.channel })
  //   const updatedView = getAskAifredAnswerModal(elements, private_metadata, pm.selectedOption, channelName)
  const updatedView = getAskAifredAnswerModal(elements, private_metadata, pm.selectedOption, channelInfo.channel.name)

  await client.views.update({ external_id: thinkingView.external_id, view: updatedView })

  //   await client.views.update({ external_id, view: updatedView })
}

const changeSummaryStyleHandler = async ({ ack, body, client }) => {
  await ack()

  await client.views.update({
    external_id: body.view.external_id,
    view: getSummarizeBlock({ private_metadata: body.view.private_metadata }),
  })
}

module.exports = { summarizeSubmissionHandler, changeSummaryStyleHandler }

const { performCommonExecution } = require(".")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { createRichText } = require("../../utils/askAifredAnything")
const { getSummarizeBlock, getSummaryResultModal } = require("../../utils/blocks/askAnything/summarizeBlocks")
const { SummaryPrompts } = require("../../utils/prompts/summary.prompts")
const { LOGGER_STEP, LOGGER_ACTION, LOGGER_INVOKER } = require("../../utils/enums/customLogger.enum")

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

const summarizeSubmissionHandler = async ({ ack, view, client, context, logger }) => {
  try {
    const { teamId, userId } = context

    logger.info("", {
      message: "Data sent to be summarized",
      section: "view",
      userId,
    })

    const pm = JSON.parse(view.private_metadata)
    const token = context.userToken

    const summaryType = view.state.values.summarize_options.acknowledgeable_summary_style.selected_option.value
    const isDateIncluded = view.state.values.date_checkbox.acknowledgeable_additional_options.selected_options.length > 0 ? "Yes" : "No"

    logger.logEvent({
      event: "alfredSummarize",
      teamId,
      distinct_id: userId,
      operationId: pm.operationId,
      functionName: "summarizeSubmissionHandler",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.EXECUTE,
      step: LOGGER_STEP.REQUEST,
      option: summaryType,
      params: { includeDates: isDateIncluded },
    })

    const summaryData = { summaryType, isDateIncluded }
    pm.aaaMeta.summary = JSON.stringify(summaryData)
    const { external_id } = await performCommonExecution({
      ack,
      userId,
      pm,
      metaPayload: { messageContext: pm.messageContext, summary: JSON.stringify(summaryData) },
    })

    const elements = await getSummarizeResponse({ client, token, pm, summaryType, isDateIncluded })

    const updatedView = getSummaryResultModal(elements, JSON.stringify(pm))

    logger.info("", { message: "navigating to summarize result modal" })

    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    logger.error("\n\n Error Occurred - aaa - summarizeSubmissionHandler: ", e)
  }
}

const changeSummaryStyleHandler = async ({ ack, body, client, logger, context }) => {
  try {
    await ack()

    const { userId, teamId } = context
    const private_metadata = body.view.private_metadata
    const pm = JSON.parse(private_metadata)

    logger.info("", {
      message: "Change summary style button clicked",
      section: "action",
      userId,
    })

    logger.logEvent({
      event: "alfredSummarize",
      operationId: pm.operationId,
      teamId,
      distinct_id: userId,
      functionName: "changeSummaryStyleHandler",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.BACK,
      step: LOGGER_STEP.RESPONSE,
    })

    //     const aaaMeta = await aaaMetaRepository.get({ userId: body.user.id })

    const previousSummarizeData = JSON.parse(pm.aaaMeta.summary)
    const view = getSummarizeBlock(private_metadata, previousSummarizeData?.summaryType, previousSummarizeData?.isDateIncluded)

    logger.info("", { message: "navigating to summarize option select modal" })

    await client.views.update({
      external_id: body.view.external_id,
      view,
    })
  } catch (e) {
    logger.error("\n\n Error Occurred - aaa - changeSummaryStyleHandler: ", e)
  }
}

module.exports = { summarizeSubmissionHandler, changeSummaryStyleHandler }

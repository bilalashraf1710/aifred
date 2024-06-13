const { AllMiddlewareArgs, SlackCommandMiddlewareArgs, SlackShortcutMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { getAskAnythingModal, chatMessageBlock, thinkingModal } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { getChannelSelectBlock } = require("../../utils/blocks/askAnything/channelBlocks")
const { getCurrentSlackTimestamp } = require("../../utils/slack")
const { AskAnythingType, SelectedOption, Sentiments, SendingOptions } = require("../../utils/enums/askAnything.enum")
const { getReportModal } = require("../../utils/blocks/askAnything/askAifredResultBlocks")
const { sentimentRepository } = require("../../repositories/sentiment.repository")
const { getAskModal } = require("../../utils/blocks/askAnything/askBlocks")
const { getSelectLanguageModal } = require("../../utils/blocks/askAnything/translateBlocks")
const { getElaborateOptionsModal } = require("../../utils/blocks/askAnything/elaborateBlocks")
const { sentimentResponses } = require("../../utils/message")
const { cloudWatch } = require("../../services/cloudwatch.service")
const { aaaMetaRepository } = require("../../repositories/aaa-meta.repository")
const { actionRepository } = require("../../repositories/action.repository")
const { noActionBlock, getActionsModal } = require("../../utils/blocks/askAnything/customActionsBlocks")
const { getSummarizeBlock } = require("../../utils/blocks/askAnything/summarizeBlocks")
const { getMessagesFromContext } = require("../../services/message.service")
const { getRefineModal } = require("../../utils/blocks/askAnything/refineBlocks")
const SentryService = require("../../services/sentry.service")
const Mixpanel = require("../../services/mixpanel.service")

function getRefineInitialValues(pm) {
  const previousData = JSON.parse(pm?.aaaMeta?.refine || "{}")
  return { initialScope: previousData?.refineStyle || "", initialTone: previousData?.refineTone || "" }
}

const createMetaDataAndShowModal = async ({ userId, channel, pm, trigger_id, client }) => {
  const aaaMeta = await aaaMetaRepository.get({ userId })

  const refineData = JSON.parse(aaaMeta?.refine || "{}")
  aaaMeta.refine = channel ? JSON.stringify(refineData[channel]) : "{}"

  const private_metadata = JSON.stringify({ ...pm, aaaMeta })
  const view = getAskAnythingModal({ private_metadata, defaultOption: aaaMeta?.selectedOption })

  await client.views.open({ trigger_id, view })
}

/**
 * @param {SlackCommandMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaCommand({ ack, client, body, logger, command, context }) {
  try {
    await ack()
    SentryService.captureEventWrapper({ message: "aaa command triggered", section: "command", userId: context.userId })
    Mixpanel.track("command", { message: "aaa command triggered" })

    const channel = command.channel_id
    const pm = { type: AskAnythingType.COMMAND, channel }
    const { userId } = context
    const { trigger_id } = body

    Mixpanel.track("navigating to aaa select main option")
    SentryService.captureMessage("navigating to aaa select main option")
    await createMetaDataAndShowModal({
      pm,
      userId,
      client,
      channel,
      trigger_id,
    })
  } catch (e) {
    Mixpanel.track("Error", { message: `Error Occurred - aaa - aaaCommand: ${e}` })
    SentryService.captureException("Error Occurred - aaa - aaaCommand", e)
    logger.warn("Error Occurred - aaa - aaaCommand", e)
  }
}

/**
 * @param {SlackShortcutMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaShortcut({ ack, client, body, shortcut, logger, context }) {
  try {
    await ack()
    Mixpanel.track("shortcut", { message: "aaa shortcut triggered" })
    SentryService.captureEventWrapper({ message: "aaa shortcut triggered", section: "shortcut", userId: context.userId })

    const channel = shortcut?.channel?.id
    let pm = { type: AskAnythingType.GLOBAL } // Default global command

    // for a specific message
    if (body.type === "message_action") {
      pm = {
        channel,
        message: shortcut.message_ts,
        type: AskAnythingType.MESSAGE,
        thread: body.message.thread_ts || body.message.ts,
      }
    }

    const { userId } = context
    const { trigger_id } = shortcut

    Mixpanel.track("navigating to aaa select main option")
    SentryService.captureMessage("navigating to aaa select main option")
    await createMetaDataAndShowModal({
      pm,
      userId,
      client,
      channel,
      trigger_id,
    })
  } catch (e) {
    logger.warn("Error Occurred - aaa aaaShortcut: ", e)
    Mixpanel.track("Error", { message: `  Error Occurred - aaa aaaShortcut: ${e}` })
    SentryService.captureException("Error Occurred - aaa aaaShortcut: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaMainOptionSelected({ ack, view, body, logger, client }) {
  try {
    Mixpanel.track("view - aaa - flow selected", { message: "aaa - main option selected" })
    SentryService.captureEventWrapper({
      userId: body.user.id,
      section: "view - aaa - flow selected",
      message: "aaa - main option selected",
    })

    const selectedOption = view.state.values.aifred_features.aaa_radio_button_select.selected_option.value
    const pm = JSON.parse(view.private_metadata)
    const userId = body.user.id

    const metaLanguage = pm?.aaaMeta?.language
    const metaMessageContext = pm?.aaaMeta?.messageContext

    const private_metadata = JSON.stringify({ ...pm, selectedOption, metaLanguage, metaMessageContext })
    const showFreeText = selectedOption === SelectedOption.TRANSLATE

    if (selectedOption === SelectedOption.CHAT) {
      await ack()

      Mixpanel.track("posting an ephemeral message to initiate chat")
      SentryService.captureMessage("posting an ephemeral message to initiate chat")
      await client.chat.postEphemeral({ user: userId, blocks: [chatMessageBlock], channel: userId })
      return
    }

    if (selectedOption === SelectedOption.REFINE) {
      const { initialScope, initialTone } = getRefineInitialValues(pm)

      const updatedView = getRefineModal({ private_metadata, initialScope, initialTone })

      Mixpanel.track("navigating to refine modal")
      SentryService.captureMessage("navigating to refine modal")
      await ack({ response_action: "update", view: updatedView })
      return
    }

    const updatedView = getChannelSelectBlock({ private_metadata, type: pm.type, selectedOption, showFreeText, metaMessageContext })

    Mixpanel.track("navigating to channel select modal")
    SentryService.captureMessage("navigating to channel select modal")
    await ack({ response_action: "update", view: updatedView })
  } catch (e) {
    logger.warn(" Error Occurred - aaa - aaaMainOptionSelected: ", e)
    Mixpanel.track("Error", { message: `  Error Occurred - aaa - aaaMainOptionSelected:  ${e}` })
    SentryService.captureException(" Error Occurred - aaa - aaaMainOptionSelected: ", e)
  }
}

async function goBackToMainScreen({ ack, body, client }) {
  try {
    await ack()
    SentryService.captureEventWrapper({ userId: body.user.id, section: "action - 2nd screen - go back", message: "Go back to select flow" })
    Mixpanel.track("action - 2nd screen - go back", { message: "Go back to select flow" })
    const { private_metadata } = body.view
    const pm = JSON.parse(private_metadata)

    const updatedView = getAskAnythingModal({ private_metadata, defaultOption: pm.selectedOption })

    SentryService.captureMessage("navigating to aaa select main option")
    Mixpanel.track("navigating to aaa select main option")
    await client.views.update({ external_id: body.view.external_id, view: updatedView })
  } catch (e) {
    console.log("\n\n Error Occurred - aaa - goBackToMainScreen: ", e)
    Mixpanel.track("Error", { message: ` Error Occurred - aaa - goBackToMainScreen:  ${e}` })
    SentryService.captureException("Error Occurred - aaa - goBackToMainScreen: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaSendAsMeAifred({ ack, view, client, context, body, logger }) {
  try {
    Mixpanel.track("view - aaa - result modal (send)", { message: "aaa - result modal (send)" })
    SentryService.captureEventWrapper({
      userId: body.user.id,
      section: "view - aaa - result modal (send)",
      message: "aaa - result modal (send)",
    })
    Mixpanel.track("result modal submitted. sending feedback, if any. Posting message, if demanded")
    SentryService.captureMessage("result modal submitted. sending feedback, if any. Posting message, if demanded")
    const user = body.user.id
    const { sentiment, element, sendingOption, pm } = extractValues(view)

    logEvents(user)
    await processSentiment({ sentiment, context, pm, blocks: body.view.blocks, ack })

    await ack()
    await processMessage({ element, sendingOption, user, token: context.userToken, pm, client })
  } catch (e) {
    logger.warn("Error Occurred - aaa - aaaSendAsMeAifred: ", e)
    Mixpanel.track("Error", { message: ` Error Occurred - aaa - aaaSendAsMeAifred:  ${e}` })
    SentryService.captureException("Error Occurred - aaa - aaaSendAsMeAifred: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaChannelSelectSubmission({ view, ack, logger, body, client, context }) {
  try {
    Mixpanel.track("view - aaa - channel and message context selected", { message: "aaa - channel and message context selected" })
    SentryService.captureEventWrapper({
      userId: body.user.id,
      section: "view - aaa - channel and message context selected",
      message: "aaa - channel and message context selected",
    })
    const values = view.state.values
    let channel = values.channel_select.channel_select_action.selected_conversation
    const messageContext = values.message_context.message_context_action.selected_option.value

    let dmChannel = null
    if (channel.startsWith("U") || channel.startsWith("W")) {
      //in case of DM selection we getting conversation id but not channel
      const dmList = await client.conversations.list({ token: context.userToken, limit: 500, exclude_archived: true, types: "im,mpim" })
      dmChannel = dmList.channels.find(({ user }) => user === channel)
    }

    channel = dmChannel?.id || channel

    const pm = JSON.parse(view?.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, channel, messageContext })

    if (pm.selectedOption === SelectedOption.CHAT) return

    const updateView = await selectedOptionModal(pm.selectedOption, private_metadata, body.user.id)
    if (!updateView) throw new Error(`No modalView found for ${pm.selectedOption}`)

    Mixpanel.track("navigating to desired modal after channel and message context selection")
    SentryService.captureMessage("navigating to desired modal after channel and message context selection")
    await ack({ response_action: "update", view: updateView })
  } catch (e) {
    logger.warn("Error Occurred - aaa - aaaChannelSelectSubmission:", e)
    Mixpanel.track("Error", { message: ` Error Occurred - aaa - aaaChannelSelectSubmission:${e}` })
    SentryService.captureException("Error Occurred - aaa - aaaChannelSelectSubmission:", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaBugReportResponse({ ack, view, context, logger, client }) {
  try {
    await ack()
    Mixpanel.track("view - aaa - bug reported", { message: "aaa - bug reported for the generated response" })
    SentryService.captureEventWrapper({
      userId: context.userId,
      section: "view - aaa - bug reported",
      message: "aaa - bug reported for the generated response",
    })
    const private_metadata = JSON.parse(view.private_metadata) ?? {}

    const values = view.state.values
    const message = values?.expected_result?.expected_result_input?.value
    const shouldShareTemporarilyFlag = values.should_share_temporarily.share_request_checkbox.selected_options.length > 0
    const reportEvent = {
      userId: context.userId,
      sentimentId: private_metadata.sentimentId,
      selectedOption: private_metadata.selectedOption,
      message,
      temporary_flag: shouldShareTemporarilyFlag,
    }

    if (shouldShareTemporarilyFlag) {
      const result = await getMessagesFromContext({ client, token: context.userToken, private_metadata })
      reportEvent.context = result.flat(2)
    }

    Mixpanel.track("sending bug report to cloud watch")
    SentryService.captureMessage("sending bug report to cloud watch")
    await cloudWatch.sendEvent("bugs", reportEvent)
  } catch (e) {
    logger.warn("  Error Occurred - aaa - aaaBugReportResponse: ", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa - aaaBugReportResponse:  ${e}` })
    SentryService.captureException("Error Occurred - aaa - aaaBugReportResponse: ", e)
  }
}

async function aaaBackToChannelSelect({ ack, body, client }) {
  try {
    await ack()
    Mixpanel.track("action - aaa - go back to channel and message context selection", {
      message: "aaa - go back to channel and message context selection",
    })
    SentryService.captureEventWrapper({
      userId: body.user.id,
      section: "action - aaa - go back to channel and message context selection",
      message: "aaa - go back to channel and message context selection",
    })
    const { private_metadata } = body.view
    const { selectedOption, ...pm } = JSON.parse(private_metadata)

    const showFreeText = selectedOption === SelectedOption.TRANSLATE
    const metaMessageContext = pm?.messageContext || pm?.aaaMeta?.messageContext

    const updatedView = getChannelSelectBlock({ private_metadata, type: pm.type, selectedOption, showFreeText, metaMessageContext })

    Mixpanel.track("navigating to channel select modal")
    SentryService.captureMessage("navigating to channel select modal")
    await client.views.update({ external_id: body.view.external_id, view: updatedView })
  } catch (e) {
    console.log("\n\n Error Occurred - aaa - aaaBackToChannelSelect: ", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa - aaaBackToChannelSelect: ${e}` })
    SentryService.captureException("Error Occurred - aaa - aaaBackToChannelSelect:", e)
  }
}

const getCustomActionsModal = async (userId, private_metadata, defaultOption) => {
  const actions = await actionRepository.query({ userId })
  actions.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

  if (!actions.length) {
    return noActionBlock(private_metadata)
  } else {
    return getActionsModal({ actions, private_metadata, defaultOption })
  }
}

async function selectedOptionModal(option, private_metadata, userId) {
  const pm = JSON.parse(private_metadata)
  switch (option) {
    case SelectedOption.ASK:
      return getAskModal(private_metadata)
    case SelectedOption.ELABORATE:
      return getElaborateOptionsModal(private_metadata, pm?.aaaMeta?.elaborate)
    case SelectedOption.TRANSLATE:
      return getSelectLanguageModal(private_metadata)
    case SelectedOption.SUMMARIZE:
      const previousSummarizeData = JSON.parse(pm?.aaaMeta?.summary || "{}")
      return getSummarizeBlock(private_metadata, previousSummarizeData?.summaryType, previousSummarizeData?.isDateIncluded)
    case SelectedOption.CUSTOM_ACTIONS:
      return await getCustomActionsModal(userId, private_metadata)
    default:
      return
  }
}

async function showThinkingModalAndUpdateContext({ ack, userId, metaPayload }) {
  await ack({ response_action: "update", view: thinkingModal })
  if (Object.keys(metaPayload).length) await aaaMetaRepository.update({ userId }, metaPayload)
  return thinkingModal.external_id
}

async function performCommonExecution({ ack, client, token, userId, pm, metaPayload }) {
  const external_id = await showThinkingModalAndUpdateContext({
    ack,
    userId,
    metaPayload: { ...metaPayload, selectedOption: pm.selectedOption },
  })
  const channelInfo = pm.channel ? await client.conversations.info({ token, channel: pm.channel }) : "DM"
  const channelName = channelInfo?.channel?.name ? `channel ${channelInfo.channel.name}` : "DM"
  return { channelName, external_id }
}

const replaceIdsWithNames = async (response, client) => {
  const regex = /<@(\w+)>/g
  let userIds = [],
    match

  while ((match = regex.exec(response)) !== null) userIds.push(match[1])

  if (!userIds.length) return response

  const users = await getUsers(client)
  userIds.forEach((id) => {
    const user = users.find((user) => user.id === id)
    response = response.replace(`<@${id}>`, `${user.real_name}`)
  })
  return response
}

const getUsers = async (client) => {
  const allUsers = []

  let users
  do {
    const payload = { limit: 200 }
    if (users?.response_metadata?.next_cursor) payload.cursor = users.response_metadata.next_cursor
    users = await client.users.list(payload)

    allUsers.push(...users.members)
  } while (users.response_metadata.next_cursor)

  return allUsers
}

// ---------- HELPER FUNCTIONS ----------

const extractValues = (view) => {
  /** @type {keyof sentimentResponses} */
  const sentiment = view.state.values.aaa_feedback.feedback_action_action?.selected_option?.value
  const element = view.state.values.rich_text_block.rich_text_input_action?.rich_text_value
  const sendingOption = view.state.values.send_message_select.send_message_select_action.selected_option?.value
  const pm = JSON.parse(view.private_metadata)

  return { sentiment, element, sendingOption, pm }
}

const logEvents = (userId) => {
  SentryService.captureEventWrapper({
    userId,
    section: "view - aaa - result modal (send)",
    message: "aaa - result modal (send)",
  })
  SentryService.captureMessage("result modal submitted. sending feedback, if any. Posting message if demanded")
}

const processSentiment = async ({ sentiment, context, pm, blocks, ack }) => {
  if (!sentiment) return

  const { id } = await sentimentRepository.put({
    userId: context.userId,
    teamId: context.teamId,
    type: pm.selectedOption,
    message: pm.thread || getCurrentSlackTimestamp(),
    response: JSON.stringify(blocks),
    sentiment,
  })

  const private_metadata = JSON.stringify({ ...pm, sentimentId: id })
  if (sentiment === Sentiments.BUG) {
    const view = getReportModal(private_metadata)
    await ack({ response_action: "update", view })

    return
  }
}

const processMessage = async ({ element, sendingOption, user, token, pm, client }) => {
  if (!element || !sendingOption) return

  const blocks = [element]

  const pmChannel = pm?.channel || user
  let channel = sendingOption === SendingOptions.REMINDER ? user : pmChannel
  let thread_ts = sendingOption === SendingOptions.THREAD_RESPONSE ? pm?.thread : undefined

  if (pm?.isFreeText) {
    await client.chat.postMessage({ channel: pm.channel || "", blocks, token })
    return
  }

  if (sendingOption === SendingOptions.CLOSE) return
  else if (sendingOption === SendingOptions.PRIVATE_REMINDER) {
    await client.chat.postEphemeral({ token, channel, user, blocks })
    return
  }

  await client.chat.postMessage({ channel, blocks, token, thread_ts })
}
module.exports = {
  aaaCommand,
  aaaShortcut,
  aaaMainOptionSelected,
  aaaSendAsMeAifred,
  goBackToMainScreen,
  aaaBugReportResponse,
  getRefineInitialValues,
  aaaChannelSelectSubmission,
  performCommonExecution,
  showThinkingModalAndUpdateContext,
  aaaBackToChannelSelect,
  replaceIdsWithNames,
  getCustomActionsModal,
  getUsers,
}

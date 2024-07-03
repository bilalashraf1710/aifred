const { AllMiddlewareArgs, SlackCommandMiddlewareArgs, SlackShortcutMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { getAskAnythingModal, chatMessageBlock, thinkingModal } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { getChannelSelectBlock } = require("../../utils/blocks/askAnything/channelBlocks")
const { getCurrentSlackTimestamp } = require("../../utils/slack")
const { AskAnythingType, SelectedOption, SendingOptions, Sentiments } = require("../../utils/enums/askAnything.enum")
const { feedbackBlocks, getReportModal, mkdContextBlock } = require("../../utils/blocks/askAnything/askAifredResultBlocks")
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
const { onboardingBlock } = require("../../utils/blocks/onboardBlocks")
const { DynamoDBInstallationStore } = require("../../middleware")
const { getMessageContext } = require("../../utils/askAifredAnything")

function getRefineInitialValues(pm) {
  const previousData = JSON.parse(pm?.aaaMeta?.refine || "{}")
  return { initialScope: previousData?.refineStyle || "", initialTone: previousData?.refineTone || "" }
}

const createMetaData = async ({ userId, channel, pm }) => {
  const aaaMeta = await aaaMetaRepository.get({ userId })

  const refineData = JSON.parse(aaaMeta?.refine || "{}")
  aaaMeta.refine = channel ? JSON.stringify(refineData[channel]) : "{}"

  return { private_metadata: JSON.stringify({ ...pm, aaaMeta }), defaultOption: aaaMeta?.selectedOption }
}

const createMetaDataAndShowModal = async ({ userId, channel, pm, trigger_id, client }) => {
  const { private_metadata, defaultOption } = await createMetaData({ userId, channel, pm })

  const view = getAskAnythingModal({ private_metadata, defaultOption: defaultOption || "ask" })
  await client.views.open({ trigger_id, view })
}

/**
 * @param {SlackCommandMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaCommand({ client, body, logger, command, context }) {
  try {
    logger.info("", { message: "aaa command triggered", section: "command", userId: context.userId })

    const channel = command.channel_id
    const pm = { type: AskAnythingType.COMMAND, channel }
    const { userId } = context
    const { trigger_id } = body

    logger.info("", { message: "navigating to aaa select main option" })

    await createMetaDataAndShowModal({
      pm,
      userId,
      client,
      channel,
      trigger_id,
    })
  } catch (e) {
    logger.warn("Error Occurred - aaa - aaaCommand", e)
  }
}

/**
 * @param {SlackShortcutMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaShortcut({ client, body, shortcut, logger, context }) {
  try {
    logger.info("", { message: "aaa shortcut triggered", section: "shortcut", userId: context.userId })

    const channel = shortcut?.channel?.id
    let pm = { type: AskAnythingType.GLOBAL } // Default global command

    // for a specific message
    if (body.type === "message_action") {
      pm = {
        channel,
        message: shortcut.message_ts,
        type: AskAnythingType.MESSAGE,
        thread: body.message.thread_ts || body.message.ts,
        hasThreadMessages: body?.message?.thread_ts,
      }
    }

    const { userId } = context
    const { trigger_id } = shortcut

    logger.info("", { message: "navigating to aaa select main option" })

    await createMetaDataAndShowModal({
      pm,
      userId,
      client,
      channel,
      trigger_id,
    })
  } catch (e) {
    logger.warn("Error Occurred - aaa aaaShortcut: ", e)
  }
}

/**
 * @param {SlackCommandMiddlewareArgs & AllMiddlewareArgs} param
 */
async function helpCommand({ client, logger, context }) {
  try {
    logger.info("", { message: "/alfred_help command triggered", section: "command", userId: context.userId })

    await client.chat.postMessage({
      token: context.botToken,
      channel: context.userId,
      blocks: onboardingBlock,
      text: "Hi :wave:, I'm Alfred, your AI-butler!I hope you're having a great day. I'm here to make your daily tasks easier. Here's how you can call on me:",
    })
  } catch (e) {
    logger.warn("Error Occurred - aaa - helpCommand", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaMainOptionSelected({ ack, view, body, logger, client, context }) {
  try {
    logger.info("", {
      userId: body.user.id,
      section: "view",
      message: "aaa - main option selected",
    })

    const selectedOption = view.state.values.aifred_features.acknowledgeable_aaa_radio_button_select.selected_option.value
    let pm = JSON.parse(view.private_metadata)
    const userId = body.user.id

    const metaLanguage = pm?.aaaMeta?.language
    const metaMessageContext = pm?.aaaMeta?.messageContext

    const private_metadata = JSON.stringify({ ...pm, selectedOption, metaLanguage, metaMessageContext })
    pm = JSON.parse(private_metadata)
    const showFreeText = selectedOption === SelectedOption.TRANSLATE

    if (selectedOption === SelectedOption.CHAT) {
      await ack()

      logger.info("", { message: "posting an ephemeral message to initiate chat" })

      await client.chat.postEphemeral({ user: userId, blocks: [chatMessageBlock], channel: userId, text: chatMessageBlock.text.text })
      return
    }

    if (selectedOption === SelectedOption.REFINE) {
      const { initialScope, initialTone } = getRefineInitialValues(pm)

      const updatedView = getRefineModal({ private_metadata, initialScope, initialTone })

      logger.info("", { message: "navigating to refine modal" })

      await ack({ response_action: "update", view: updatedView })
      return
    }

    const isMessageShortcut = await messageShortcutHandler({ pm, logger, userId, ack, client, userToken: context.userToken })
    if (isMessageShortcut) return

    const updatedView = getChannelSelectBlock({ private_metadata, selectedOption, showFreeText })
    await ack({ response_action: "update", view: updatedView })
    logger.info("", { message: "navigating to channel select modal" })
  } catch (e) {
    logger.warn(" Error Occurred - aaa - aaaMainOptionSelected: ", e)
  }
}

const messageShortcutHandler = async ({ pm, logger, userId, ack, client, userToken }) => {
  const { isThreadMessage, hasThreadMessages, channelInitialOption } = getMessageContext(pm)
  const isMessageShortcut = pm.type === AskAnythingType.MESSAGE
  const isNotAThread = isThreadMessage || !hasThreadMessages

  if (!isMessageShortcut || !isNotAThread) return false

  logger.info("", {
    userId,
    section: "view",
    message: "aaa - channel and message context selected",
  })

  await openFeatureModal({
    pm,
    ack,
    client,
    userId,
    channel: pm.channel,
    userToken,
    messageContext: channelInitialOption.value,
  })

  logger.info("", {
    message: "navigating to desired modal after channel and message context selection",
  })
  return true
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function openFeatureModal({ ack, client, userId, channel, messageContext, userToken, pm }) {
  let dmChannel = null
  if (channel.startsWith("U") || channel.startsWith("W")) {
    //in case of DM selection we getting conversation id but not channel
    const dmList = await client.conversations.list({
      token: userToken,
      limit: 500,
      exclude_archived: true,
      types: "im,mpim",
    })
    dmChannel = dmList.channels.find(({ user }) => user === channel)
  }
  channel = dmChannel?.id || channel

  const private_metadata = JSON.stringify({
    ...pm,
    channel,
    messageContext,
  })
  const updateView = await selectedOptionModal(pm.selectedOption, private_metadata, userId)
  if (!updateView) throw new Error(`No modalView found for ${pm.selectedOption}`)

  await ack({ response_action: "update", view: updateView })
}

async function goBackToMainScreen({ ack, body, client, logger }) {
  try {
    await ack()
    logger.info("", { userId: body.user.id, section: "action", message: "Go back to select flow" })

    const { private_metadata } = body.view
    const pm = JSON.parse(private_metadata)

    const updatedView = getAskAnythingModal({ private_metadata, defaultOption: pm?.selectedOption })

    logger.info("", { message: "navigating to aaa select main option" })

    await client.views.update({ external_id: body.view.external_id, view: updatedView })
  } catch (e) {
    logger.warn("\n\n Error Occurred - aaa - goBackToMainScreen: ", e)
  }
}

const getViewAfterFeedback = (sentiment, previousView) => {
  const sentimentText = sentimentResponses[sentiment]
  const { id, team_id, state, hash, previous_view_id, root_view_id, app_id, app_installed_team_id, bot_id, ...view } = previousView
  view.callback_id = "aaa_result_modal"
  const indexofFeedbackBock = previousView.blocks.findIndex((block) => block.block_id === feedbackBlocks[0].block_id)
  view.blocks[indexofFeedbackBock] = mkdContextBlock(sentimentText)

  return view
}

async function processSentimentWrapper({ body, client, context, ack, logger, action }) {
  await ack()
  const { sentiment, pm, blocks, external_id } = extractValues(body.view)
  logger.info("", { message: `received this feedback: ${sentiment}` })

  const { id: sentimentId } = await sentimentRepository.put({
    userId: context.userId,
    teamId: context.teamId,
    type: pm?.selectedOption || "",
    message: pm.thread || getCurrentSlackTimestamp(),
    response: JSON.stringify(blocks),
    sentiment,
  })

  const view = getViewAfterFeedback(sentiment, body.view)
  if (sentiment !== Sentiments.BUG) return await client.views.update({ view, external_id })

  const private_metadata = JSON.stringify({ ...pm, sentimentId })
  const reportModal = getReportModal(private_metadata)

  logger.info("", { message: `opening the reporting a bug modal` })
  await client.views.update({ view: reportModal, external_id })
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaSendAsMeAifred({ ack, view, client, context, body, logger }) {
  try {
    await ack()
    const user = body.user.id
    logEvents(user, logger)
    const { sentiment, element, sendingOption, pm } = extractValues(view)
    logger.info("", { message: `received this feedback: ${sentiment}` })

    await processSentiment({ sentiment, context, pm, blocks: body.view.blocks, ack })
    await processMessage({ element, sendingOption, user, token: context.userToken, pm, client })
  } catch (e) {
    logger.warn("Error Occurred - aaa - aaaSendAsMeAifred: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaChannelSelectSubmission({ view, ack, logger, body, client, context }) {
  try {
    logger.info("", {
      userId: body.user.id,
      section: "view",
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

    logger.info("", { message: "navigating to desired modal after channel and message context selection" })

    await ack({ response_action: "update", view: updateView })
  } catch (e) {
    logger.warn("Error Occurred - aaa - aaaChannelSelectSubmission:", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaBugReportResponse({ ack, view, context, logger, client }) {
  try {
    await ack()

    logger.info("", {
      userId: context.userId,
      section: "view",
      message: "aaa - bug reported for the generated response",
    })

    const private_metadata = JSON.parse(view.private_metadata) ?? {}

    const userId = context.userId
    const values = view.state.values
    const message = values?.expected_result?.expected_result_input?.value
    const shouldShareTemporarilyFlag = values.should_share_temporarily.share_request_checkbox.selected_options.length > 0
    const reportEvent = {
      userId,
      sentimentId: private_metadata.sentimentId,
      selectedOption: private_metadata.selectedOption,
      message,
      temporary_flag: shouldShareTemporarilyFlag,
    }

    if (shouldShareTemporarilyFlag)
      reportEvent.context = await getRequestContext({ private_metadata, client, token: context.userToken, userId })

    logger.info("", { message: `sending bug report to cloud watch: ${JSON.stringify(reportEvent)}`, section: "bug", userId })

    await cloudWatch.sendEvent("bugs", reportEvent)
  } catch (e) {
    logger.warn("  Error Occurred - aaa - aaaBugReportResponse: ", e)
  }
}

const getRequestContext = async ({ private_metadata, client, token, userId }) => {
  if (private_metadata.selectedOption === SelectedOption.TRANSLATE && private_metadata.isFreeText) return private_metadata.freeText
  if (private_metadata.selectedOption === SelectedOption.REFINE) {
    const { refineText } = await aaaMetaRepository.get({ userId })
    await aaaMetaRepository.update({ userId }, { refineText: "" })
    return refineText
  }

  const result = await getMessagesFromContext({ client, token, private_metadata })
  return result
}

async function aaaBackToChannelSelect({ ack, body, client, logger }) {
  try {
    await ack()

    logger.info("", {
      userId: body.user.id,
      section: "action",
      message: "aaa - go back to channel and message context selection",
    })

    const { private_metadata } = body.view
    const { selectedOption, ...pm } = JSON.parse(private_metadata)

    const showFreeText = selectedOption === SelectedOption.TRANSLATE

    const updatedView = getChannelSelectBlock({ private_metadata, selectedOption, showFreeText })

    logger.info("", { message: "navigating to channel select modal" })

    await client.views.update({ external_id: body.view.external_id, view: updatedView })
  } catch (e) {
    logger.warn("\n\n Error Occurred - aaa - aaaBackToChannelSelect: ", e)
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
    metaPayload: { ...metaPayload, selectedOption: pm?.selectedOption || "" },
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

async function tokensRevoked({ logger, context, payload }) {
  const store = new DynamoDBInstallationStore()
  const id = context.isEnterpriseInstall ? context.enterpriseId : context.teamId
  let tokens = payload.tokens.oauth
  tokens = tokens.length > 0 ? tokens : payload.tokens.bot
  const deletionPromises = tokens.map((userId) => {
    return store.deleteInstallation(id, userId, logger)
  })

  await Promise.allSettled(deletionPromises)
}

// ---------- HELPER FUNCTIONS ----------

const extractValues = (view) => {
  /** @type {keyof sentimentResponses} */
  const sentiment = view.state.values.aaa_feedback.aaa_result_feedback_action?.selected_option?.value
  const element = view.state.values.rich_text_block.rich_text_input_action?.rich_text_value
  const sendingOption = view.state.values.send_message_select.send_message_select_action.selected_option?.value
  const pm = JSON.parse(view.private_metadata)

  return { sentiment, element, sendingOption, pm, blocks: view?.blocks, external_id: view?.external_id }
}

const logEvents = (userId, logger) => {
  logger.info("", {
    userId,
    section: "view",
    message: "aaa - result modal (send)",
  })

  logger.info("", { message: "result modal submitted. sending feedback, if any. Posting message if demanded" })
}

const processSentiment = async ({ sentiment, context, pm, blocks }) => {
  if (!sentiment) return

  await sentimentRepository.put({
    userId: context.userId,
    teamId: context.teamId,
    type: pm?.selectedOption || "",
    message: pm?.thread || getCurrentSlackTimestamp(),
    response: JSON.stringify(blocks),
    sentiment,
  })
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
  helpCommand,
  aaaBugReportResponse,
  getRefineInitialValues,
  aaaChannelSelectSubmission,
  performCommonExecution,
  showThinkingModalAndUpdateContext,
  aaaBackToChannelSelect,
  replaceIdsWithNames,
  getCustomActionsModal,
  createMetaData,
  getUsers,
  tokensRevoked,
  processSentimentWrapper,
}

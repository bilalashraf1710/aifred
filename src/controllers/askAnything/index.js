const {
  AllMiddlewareArgs,
  Block,
  SlackActionMiddlewareArgs,
  SlackCommandMiddlewareArgs,
  SlackShortcutMiddlewareArgs,
  SlackViewMiddlewareArgs,
} = require("@slack/bolt")
const { getAskAnythingModal, chatMessageBlock, thinkingModal } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { getChannelSelectBlock } = require("../../utils/blocks/askAnything/channelBlocks")
const { getCurrentSlackTimestamp } = require("../../utils/slack")
const { AskAnythingType, SelectedOption, Sentiments } = require("../../utils/enums/askAnything.enum")
const { mkdContextBlock, getReportModal, getUpdatedResultModal } = require("../../utils/blocks/askAnything/askAifredResultBlocks")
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

function getRefineInitialValues({ pm }) {
  const previousData = JSON.parse(pm?.aaaMeta?.refine || "{}")

  const initialScope = previousData?.refineStyle || ""
  const initialTone = previousData?.refineTone || ""
  const initialText = previousData?.refineText || ""

  return { initialScope, initialTone, initialText }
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
    const channel = command.channel_id
    const pm = { type: AskAnythingType.COMMAND, channel }
    const { userId } = context
    const { trigger_id } = body
    await createMetaDataAndShowModal({
      pm,
      userId,
      client,
      channel,
      trigger_id,
    })
  } catch (error) {
    SentryService.captureException("askAlfredAnything - aaaCommand", error)
    logger.warn("askAlfredAnythingCommand - Error: ", error)
  }
}

/**
 * @param {SlackShortcutMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaShortcut({ ack, client, body, shortcut, logger, context }) {
  try {
    await ack()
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
    await createMetaDataAndShowModal({
      pm,
      userId,
      client,
      channel,
      trigger_id,
    })
  } catch (error) {
    logger.warn("askAlfredAnythingShortcut - Error: ", error)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaMainOptionSelected({ ack, view, body, logger, client }) {
  try {
    const selectedOption = view.state.values.aifred_features.aaa_radio_button_select.selected_option.value
    const pm = JSON.parse(view.private_metadata)
    const userId = body.user.id

    const metaLanguage = pm?.aaaMeta?.language
    const metaMessageContext = pm?.aaaMeta?.messageContext

    const private_metadata = JSON.stringify({ ...pm, selectedOption, metaLanguage, metaMessageContext })
    const showFreeText = selectedOption === SelectedOption.TRANSLATE

    if (selectedOption === SelectedOption.CHAT) {
      await ack()
      await client.chat.postEphemeral({ user: userId, blocks: [chatMessageBlock], channel: userId })
      return
    }

    if (selectedOption === SelectedOption.REFINE) {
      const { initialScope, initialTone, initialText } = getRefineInitialValues({ pm })

      const updatedView = getRefineModal({ private_metadata, initialScope, initialTone, initialText })
      await ack({ response_action: "update", view: updatedView })
      return
    }

    const updatedView = getChannelSelectBlock({ private_metadata, type: pm.type, selectedOption, showFreeText, metaMessageContext })
    await ack({ response_action: "update", view: updatedView })
  } catch (error) {
    logger.warn("askAlfredAnythingView - Error: ", error)
  }
}

async function goBackToMainScreen({ ack, body, client }) {
  await ack()
  const { private_metadata } = body.view
  const pm = JSON.parse(private_metadata)

  const updatedView = getAskAnythingModal({ private_metadata, defaultOption: pm.selectedOption })
  await client.views.update({ external_id: body.view.external_id, view: updatedView })
}

const EXCEPTIONS = [SelectedOption.SUMMARIZE, SelectedOption.REFINE]

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaSendAsMeAifred({ ack, view, client, context, body, logger }) {
  try {
    await ack()

    const private_metadata = JSON.parse(view.private_metadata)
    const element = view.state.values.rich_text_block.rich_text_input_action.rich_text_value

    if (!element) return

    const blocks = [element]

    const token =
      private_metadata.selectedOption === SelectedOption.SUMMARIZE || !private_metadata.channel ? context.botToken : context.userToken

    if (private_metadata?.isFreeText) {
      await client.chat.postMessage({ channel: private_metadata.channel || "", blocks, token })
      return
    }
    const channel =
      private_metadata.selectedOption === SelectedOption.SUMMARIZE || !private_metadata.channel
        ? body.user.id
        : private_metadata.channel || ""

    const thread_ts = private_metadata.type === AskAnythingType.GLOBAL ? undefined : private_metadata.thread
    await client.chat.postMessage({ channel, blocks, token, thread_ts })
  } catch (error) {
    logger.warn("aaaSendAsMeAifred - Error:", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaFeedbackActionDispatch({ ack, client, body, context, action, logger }) {
  try {
    await ack()
    const external_id = body.view.external_id

    /** @type {keyof sentimentResponses} */
    const sentiment = action.selected_option.value
    const pm = JSON.parse(body.view.private_metadata)

    /** @type {Block[]} */
    const blocks = body.view.blocks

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
      await client.views.update({ external_id, view })
      return
    }

    const updatedBlocks = blocks.map((block) => {
      if (block.block_id === "feedback_action") {
        return mkdContextBlock(sentimentResponses[sentiment])
      }
      return block
    })

    const view = getUpdatedResultModal({ private_metadata, option: pm.selectedOption, external_id, blocks: updatedBlocks })
    await client.views.update({ external_id, view })
  } catch (e) {
    logger.warn("aaaFeedbackActionDispatch - Error:", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaChannelSelectSubmission({ view, ack, logger, body, client, context }) {
  try {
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
    await ack({ response_action: "update", view: updateView })
  } catch (error) {
    logger.warn("channelSelectSubmissionView - Error:", error)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaBugReportResponse({ ack, view, context, logger, client }) {
  try {
    await ack()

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

    await cloudWatch.sendEvent("bugs", reportEvent)
  } catch (error) {
    logger.warn("aaaBugReportResponse - Error:", error)
  }
}

async function aaaBackToChannelSelect({ ack, body, client }) {
  await ack()
  const { private_metadata } = body.view
  const { selectedOption, ...pm } = JSON.parse(private_metadata)

  const showFreeText = selectedOption === SelectedOption.TRANSLATE
  const metaMessageContext = pm?.messageContext || pm?.aaaMeta?.messageContext

  const updatedView = getChannelSelectBlock({ private_metadata, type: pm.type, selectedOption, showFreeText, metaMessageContext })
  await client.views.update({ external_id: body.view.external_id, view: updatedView })
}

const getCustomActionsModal = async (userId, private_metadata) => {
  const actions = await actionRepository.query({ userId })
  actions.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

  if (!actions.length) {
    return noActionBlock(private_metadata)
  } else {
    return getActionsModal({ actions, private_metadata })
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

module.exports = {
  aaaCommand,
  aaaShortcut,
  aaaMainOptionSelected,
  aaaSendAsMeAifred,
  aaaFeedbackActionDispatch,
  goBackToMainScreen,
  aaaBugReportResponse,
  getRefineInitialValues,
  aaaChannelSelectSubmission,
  performCommonExecution,
  showThinkingModalAndUpdateContext,
  aaaBackToChannelSelect,
  replaceIdsWithNames,
  getUsers,
}

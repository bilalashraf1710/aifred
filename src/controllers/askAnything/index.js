const {
  AllMiddlewareArgs,
  Block,
  SlackActionMiddlewareArgs,
  SlackCommandMiddlewareArgs,
  SlackShortcutMiddlewareArgs,
  SlackViewMiddlewareArgs,
} = require("@slack/bolt")
const { getAskAnythingModal, chatMessageBlock, getThinkingModal } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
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

/**
 * @param {SlackCommandMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaCommand({ ack, client, body, logger }) {
  try {
    await ack()

    const private_metadata = JSON.stringify({ type: AskAnythingType.COMMAND })
    const view = getAskAnythingModal({ private_metadata })

    await client.views.open({ trigger_id: body.trigger_id, view })
  } catch (error) {
    logger.warn("askAlfredAnythingCommand - Error: ", error)
  }
}

/**
 * @param {SlackShortcutMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaShortcut({ ack, client, body, shortcut, logger }) {
  try {
    await ack()

    let private_metadata = { type: AskAnythingType.GLOBAL } // Default global command
    // for a specific message
    if (body.type === "message_action") {
      private_metadata = {
        channel: shortcut.channel.id,
        message: shortcut.message_ts,
        type: AskAnythingType.MESSAGE,
        thread: body.message.thread_ts || body.message.ts,
      }
    }

    const view = getAskAnythingModal({ private_metadata: JSON.stringify(private_metadata) })
    await client.views.open({ trigger_id: shortcut.trigger_id, view })
  } catch (error) {
    logger.warn("askAlfredAnythingShortcut - Error: ", error)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaFlowSelected({ ack, view, body, logger, client }) {
  try {
    const selectedOption = view.state.values.aifred_features.aaa_radio_button_select.selected_option.value
    const pm = JSON.parse(view.private_metadata)

    const meta = await aaaMetaRepository.get({ userId: body.user.id })

    const metaLanguage = meta?.language
    const metaMessageContext = meta?.messageContext

    const private_metadata = JSON.stringify({ ...pm, selectedOption, metaLanguage, metaMessageContext })
    const showFreeText = selectedOption === SelectedOption.TRANSLATE

    if (selectedOption === SelectedOption.CHAT) {
      await ack()
      const userId = body.user.id
      await client.chat.postEphemeral({ user: userId, blocks: [chatMessageBlock], channel: userId })
      return
    }

    const updatedView = getChannelSelectBlock({ private_metadata, type: pm.type, selectedOption, showFreeText, metaMessageContext })
    await ack({ response_action: "update", view: updatedView })
  } catch (error) {
    logger.warn("askAlfredAnythingView - Error: ", error)
  }
}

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
    const token = context.userToken

    if (private_metadata?.isFreeText) {
      await client.chat.postMessage({ channel: private_metadata.channel || "", blocks, token })
      return
    }

    const thread_ts = private_metadata.type === AskAnythingType.GLOBAL ? undefined : private_metadata.thread
    await client.chat.postMessage({ channel: private_metadata.channel || "", blocks, token, thread_ts })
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
async function aaaChannelSelectSubmission({ view, ack, logger, body }) {
  try {
    const values = view.state.values
    const channel = values.channel_select.channel_select_action.selected_conversation
    const messageContext = values.message_context.message_context_action.selected_option.value

    const pm = JSON.parse(view?.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, channel, messageContext })

    let updateView
    switch (pm.selectedOption) {
      case SelectedOption.ASK:
        updateView = getAskModal({ private_metadata })
        break
      case SelectedOption.CHAT:
        return
      case SelectedOption.CUSTOM_ACTIONS:
        const actions = await actionRepository.query({ userId: body.user.id })
        actions.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

        if (!actions.length) {
          updateView = noActionBlock(private_metadata)
        } else {
          updateView = getActionsModal({ actions, private_metadata })
        }
        break
      case SelectedOption.ELABORATE:
        updateView = getElaborateOptionsModal(private_metadata)
        break
      case SelectedOption.TRANSLATE:
        updateView = getSelectLanguageModal({ private_metadata, metaLanguage: pm.metaLanguage })
        break
      case SelectedOption.REFINE:
      case SelectedOption.SUMMARIZE:
        updateView = getSummarizeBlock({ private_metadata })
        break
      default:
        updateView = getSelectLanguageModal({ private_metadata })
    }

    await ack({ response_action: "update", view: updateView })
  } catch (error) {
    logger.warn("channelSelectSubmissionView - Error:", error)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaReportResponse({ ack, view, context, logger, client }) {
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
    logger.warn("aaaReportResponse - Error:", error)
  }
}

async function showThinkingModalAndUpdateContext({ ack, userId, metaPayload }) {
  const thinkingView = getThinkingModal()
  await ack({ response_action: "update", view: thinkingView })

  await aaaMetaRepository.update({ userId }, metaPayload)
  return thinkingView.external_id
}

async function performCommonExecution({ ack, client, token, userId, pm, metaPayload }) {
  const external_id = await showThinkingModalAndUpdateContext({ ack, userId, metaPayload })
  const channelInfo = await client.conversations.info({ token, channel: pm.channel })
  return { channelName: channelInfo.channel.name, external_id }
}

module.exports = {
  aaaCommand,
  aaaShortcut,
  aaaFlowSelected,
  aaaSendAsMeAifred,
  aaaFeedbackActionDispatch,
  aaaReportResponse,
  aaaChannelSelectSubmission,
  performCommonExecution,
  showThinkingModalAndUpdateContext,
}

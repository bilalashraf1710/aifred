const {
  AllMiddlewareArgs,
  Block,
  SlackActionMiddlewareArgs,
  SlackCommandMiddlewareArgs,
  SlackShortcutMiddlewareArgs,
  SlackViewMiddlewareArgs,
} = require("@slack/bolt")
const { getAskAnythingModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { getChannelSelectBlock } = require("../utils/blocks/askAnything/channelBlocks")
const { getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAnythingType } = require("../utils/enums/askAnything.enum")
const { SelectedOption } = require("../utils/enums/askAnything.enum")
const { mkdContextBlock } = require("../utils/blocks/askAifredResultBlocks")
const { sentimentRepository } = require("../repositories/sentiment.repository")
const { getAskModal } = require("../utils/blocks/askBlocks")
const { getSelectLanguageModal } = require("../utils/blocks/translateBlocks")
const { getElaborateOptionsModal } = require("../utils/blocks/askAnything/elaborateBlocks")
const { sentimentResponses } = require("../utils/message")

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
async function aaaFlowSelected({ ack, view, logger }) {
  try {
    const selectedOption = view.state.values.aifred_features.aaa_radio_button_select.selected_option.value
    const pm = JSON.parse(view.private_metadata)

    const private_metadata = JSON.stringify({ ...pm, selectedOption })
    const showFreeText = pm.selectedOption === SelectedOption.TRANSLATE

    const updatedView = getChannelSelectBlock({ private_metadata, type: pm.type, selectedOption, showFreeText })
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
      await client.chat.postMessage({ channel: body.user.id || "", blocks, token })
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

    /** @type {keyof sentimentResponses} */
    const sentiment = action.selected_option.value
    const private_metadata = JSON.parse(body.view.private_metadata)

    /** @type {Block[]} */
    const blocks = body.view.blocks

    await sentimentRepository.put({
      userId: context.userId,
      teamId: context.teamId,
      type: private_metadata.selectedOption,
      message: private_metadata.thread || getCurrentSlackTimestamp(),
      response: JSON.stringify(blocks),
      sentiment,
    })

    const updatedBlocks = blocks.map((block) => {
      if (block.block_id === "feedback_action") {
        return mkdContextBlock(sentimentResponses[sentiment])
      }
      return block
    })

    console.log(body.view)
    const view = { ...body.view, blocks: updatedBlocks }
    await client.views.update({ external_id: body.view.external_id, view })
  } catch (e) {
    logger.warn("aaaFeedbackActionDispatch - Error:", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param
 */
async function aaaChannelSelectSubmission({ view, ack, logger }) {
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
      case SelectedOption.ELABORATE:
        updateView = getElaborateOptionsModal(private_metadata)
        break
      case SelectedOption.TRANSLATE:
        updateView = getSelectLanguageModal({ private_metadata })
        break
      case SelectedOption.REFINE:
      case SelectedOption.SUMMARIZE:
      default:
        updateView = getSelectLanguageModal({ private_metadata })
    }

    await ack({ response_action: "update", view: updateView })
  } catch (error) {
    logger.warn("channelSelectSubmissionView - Error:", error)
  }
}

module.exports = {
  aaaCommand,
  aaaShortcut,
  aaaFlowSelected,
  aaaSendAsMeAifred,
  aaaFeedbackActionDispatch,
  aaaChannelSelectSubmission,
}

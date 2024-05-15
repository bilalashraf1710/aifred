const { getAskAnythingBlock } = require("../utils/blocks/askAifredAnythingBlocks")
const { getChannelSelectBlock } = require("../utils/blocks/askAnything/channelBlocks")
const { getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAnythingType } = require("../utils/enums/askAnything.enum")
const { SelectedOption } = require("../utils/enums/askAnything.enum")
const { getResultTitle } = require("../utils/blocks/askAifredResultBlocks")
const { sentimentRepository } = require("../repositories/sentiment.repository")
const { sentimentResponses } = require("../utils/message")
const { getAskBlocks } = require("../utils/blocks/askBlocks")
const { getElaborateOptionsModal } = require("../utils/blocks/askAnything/elaborateBlocks")
const { getSelectLanguageModal } = require("../utils/blocks/translateBlocks")

async function askAlfredAnythingCommand({ ack, client, body }) {
  try {
    await ack()

    const private_metadata = JSON.stringify({ type: AskAnythingType.COMMAND })
    const view = getAskAnythingBlock({ private_metadata })

    await client.views.open({ trigger_id: body.trigger_id, view })
  } catch (error) {
    console.log("askAlfredAnythingCommand - Error: ", error)
  }
}

async function askAlfredAnythingShortcut({ ack, client, body, shortcut }) {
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

    const view = getAskAnythingBlock({ private_metadata: JSON.stringify(private_metadata) })
    await client.views.open({ trigger_id: shortcut.trigger_id, view })
  } catch (error) {
    console.log("askAlfredAnythingShortcut - Error: ", error)
  }
}

async function askAlfredAnythingView({ ack, view }) {
  try {
    let selectedOption = view.state.values["/J01h"].radio_button_select.selected_option.value

    const pm = JSON.parse(view.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, selectedOption })

    let flowView
    switch (selectedOption) {
      case SelectedOption.ASK:
      case SelectedOption.ELABORATE:
      case SelectedOption.TRANSLATE:
        flowView = getChannelSelectBlock({ private_metadata, type: pm.type, selectedOption })
        break
      case SelectedOption.CHAT:
      case SelectedOption.CUSTOM_ACTIONS:
      case SelectedOption.REFINE:
      case SelectedOption.SUMMARIZE:
      default:
        flowView = getChannelSelectBlock({ private_metadata, type: pm.type })
    }

    await ack({ response_action: "update", view: flowView })
  } catch (error) {
    console.log("askAlfredAnythingView - Error: ", error)
  }
}

async function channelSelectSubmission({ view, ack }) {
  try {
    const values = view.state.values
    const channel = values.channel_select.channel_select_action.selected_conversation
    const messageContext = values.message_context.message_context_action.selected_option.value

    const pm = JSON.parse(view.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, channel, messageContext })

    let updatedView
    switch (pm.selectedOption) {
      case SelectedOption.ASK:
        updatedView = getAskBlocks({ private_metadata })
        break
      case SelectedOption.CHAT:
      case SelectedOption.CUSTOM_ACTIONS:
      case SelectedOption.ELABORATE:
        updatedView = getElaborateOptionsModal(private_metadata)
        break
      case SelectedOption.TRANSLATE:
        updatedView = getSelectLanguageModal({ private_metadata })
        break
      case SelectedOption.REFINE:
      case SelectedOption.SUMMARIZE:
      default:
        updatedView = getSelectLanguageModal({ private_metadata })
    }

    await ack({ response_action: "update", view: updatedView })
  } catch (error) {
    console.log("channelSelectSubmission - Error:", error)
  }
}

async function translationResultView({ ack, view, client, context, body }) {
  try {
    await ack()

    const private_metadata = JSON.parse(view.private_metadata)

    const element = body.view.state.values.rich_text_block.rich_text_input_action.rich_text_value
    const blocks = [element]

    if (private_metadata?.isFreeText) {
      await client.chat.postMessage({ channel: body.user.id || "", blocks, token: context.userToken })
      return
    }

    const channel = private_metadata.channel || ""
    const thread_ts = private_metadata.type === AskAnythingType.GLOBAL ? undefined : private_metadata.thread
    await client.chat.postMessage({ channel, blocks, token: context.userToken, thread_ts })
  } catch (error) {
    console.log("translationResultView - Error: ", error)
  }
}

async function askAifredAnythingFeedbackActionDispatch({ ack, client, body, context, action }) {
  await ack()

  const selectedOption = action.selected_option.value
  const text = sentimentResponses[selectedOption] ?? sentimentRepository[""]
  const block = { type: "context", elements: [{ type: "mrkdwn", text }] }

  const private_metadata = JSON.parse(body.view.private_metadata)

  const item = {
    userId: context.userId,
    teamId: context.teamId,
    type: private_metadata.selectedOption,
    message: private_metadata.thread || getCurrentSlackTimestamp(),
    response: JSON.stringify(body.view.blocks),
    sentiment: action.selected_option.value,
  }

  await sentimentRepository.put(item)

  const flow = "translate"
  body.view.blocks[2] = block
  await client.views.update({
    external_id: body.view.external_id,
    view: {
      type: "modal",
      private_metadata: body?.view?.private_metadata || "",
      callback_id: "translation_answer_modal",
      external_id: "translation_result_after_feedback",
      title: getResultTitle(flow),
      submit: { type: "plain_text", text: "Send As Me, Alfred" },
      close: { type: "plain_text", text: "Close" },
      blocks: body.view.blocks,
    },
  })
}

module.exports = {
  channelSelectSubmission,
  askAlfredAnythingCommand,
  askAlfredAnythingShortcut,
  askAlfredAnythingView,
  translationResultView,
  AskAnythingType,
  askAifredAnythingFeedbackActionDispatch,
}

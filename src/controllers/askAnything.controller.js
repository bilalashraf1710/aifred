const { getAskAnythingBlock } = require("../utils/blocks/askAifredAnythingBlocks")
const { getChannelSelectBlock } = require("../utils/blocks/askAnything/channelBlocks")
const { getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAnythingType } = require("../utils/enums/askAnything.enum")
const { SelectedOption } = require("../utils/enums/askAnything.enum")
const { getResultTitle, getFeedbackSubmittedBlock } = require("../utils/blocks/askAifredResultBlocks")
const { sentimentRepository } = require("../repositories/sentiment.repository")
const { chatMessageBlock } = require("../utils/blocks/askAifredAnythingBlocks")
const { getAskBlocks } = require("../utils/blocks/askBlocks")
const { getSelectLanguageModal } = require("../utils/blocks/translateBlocks")

async function aaaCommand({ ack, client, body }) {
  try {
    await ack()

    const private_metadata = JSON.stringify({ type: AskAnythingType.COMMAND })
    const view = getAskAnythingBlock({ private_metadata })

    await client.views.open({ trigger_id: body.trigger_id, view })
  } catch (error) {
    console.log("askAlfredAnythingCommand - Error: ", error)
  }
}

async function aaaShortcut({ ack, client, body, shortcut }) {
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

async function aaaFlowSelected({ ack, view, client, body, context }) {
  try {
    const selectedOption = view.state.values["/J01h"].radio_button_select.selected_option.value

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
        await chatDispatchMessage({ ack, client, userId: body.user.id, token: context.botToken })
        return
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

async function aaaAcknowledgeOnly({ ack }) {
  try {
    await ack()
  } catch (e) {
    console.log("Error Occurred in aaaAcknowledgeOnly:", e)
  }
}

async function aaaSendAsMeAifred({ ack, view, client, context, body }) {
  try {
    await ack()

    const private_metadata = JSON.parse(view.private_metadata)

    const element = body.view.state.values.rich_text_block.rich_text_input_action.rich_text_value
    const blocks = [element]

    if (!blocks.length) return

    if (private_metadata?.isFreeText) {
      await client.chat.postMessage({ channel: body.user.id || "", blocks, token: context.userToken })
      return
    }

    if (private_metadata.type === AskAnythingType.GLOBAL) {
      await client.chat.postMessage({
        channel: private_metadata.channel || "",
        blocks,
        token: context.userToken,
      })
    } else {
      await client.chat.postMessage({
        channel: private_metadata.channel || "",
        blocks,
        token: context.userToken,
        thread_ts: private_metadata.thread,
      })
    }
  } catch (e) {
    console.log("Error Occurred in aaaSendAsMeAifred:", e)
  }
}

async function aaaFeedbackActionDispatch({ ack, client, body, context, action }) {
  try {
    await ack()

    const block = getFeedbackSubmittedBlock(action.selected_option.value)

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
    const blocks = body.view.blocks
    for (let i = 0; i < blocks.length; i++) if (blocks[i].block_id === "feedback_action") blocks[i] = block

    const external_id = body.view.external_id
    await client.views.update({
      external_id,
      view: {
        type: "modal",
        private_metadata: body?.view?.private_metadata || "",
        callback_id: "aaa_result_modal",
        external_id,
        title: getResultTitle(private_metadata.selectedOption),
        submit: {
          type: "plain_text",
          text: "Send As Me, Alfred",
        },
        close: {
          type: "plain_text",
          text: "Close",
        },
        blocks,
      },
    })
  } catch (e) {
    console.log("Error Occurred in aaaFeedbackActionDispatch:", e)
  }
}

async function chatDispatchMessage({ ack, client, userId, token }) {
  await ack()
  await client.chat.postEphemeral({
    user: userId,
    blocks: chatMessageBlock,
    token,
    channel: userId,
  })
  return
}

async function aaaChannelSelectSubmission({ view, ack }) {
  try {
    const values = view.state.values
    const channel = values.aaa_channel_select.channel_select_action.selected_conversation
    const messageContext = values.message_context.message_context_action.selected_option.value
    const private_metadata = JSON.parse(view?.private_metadata)
    private_metadata.channel = channel
    private_metadata.messageContext = messageContext
    let ackObject = {
      response_action: "update",
    }
    switch (private_metadata.selectedOption) {
      case SelectedOption.ASK:
        ackObject.view = getAskBlocks({ private_metadata: JSON.stringify(private_metadata) })

        break
      case SelectedOption.CHAT:
        return
      case SelectedOption.CUSTOM_ACTIONS:
      case SelectedOption.ELABORATE:
      case SelectedOption.TRANSLATE:
        ackObject.view = getSelectLanguageModal({ private_metadata: JSON.stringify(private_metadata) })
        break
      case SelectedOption.REFINE:
      case SelectedOption.SUMMARIZE:
      default:
        ackObject.view = getSelectLanguageModal({ private_metadata: JSON.stringify(private_metadata) })
    }

    await ack(ackObject)
  } catch (e) {
    console.log("Error Occurred in aaaChannelSelectSubmission:", e)
  }
}

module.exports = {
  aaaCommand,
  aaaShortcut,
  aaaFlowSelected,
  aaaSendAsMeAifred,
  aaaAcknowledgeOnly,
  AskAnythingType,
  aaaFeedbackActionDispatch,
  chatDispatchMessage,
  aaaChannelSelectSubmission,
}

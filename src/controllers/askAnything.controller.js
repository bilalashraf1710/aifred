const { getAskAnythingBlock } = require("../utils/blocks/askAifredAnythingBlocks")
const { getChannelSelectBlock } = require("../utils/blocks/translateBlocks")
const { getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAnythingType } = require("../utils/enums/askAnything.enum")
const { SelectedOption } = require("../utils/enums/askAnything.enum")
const { getResultTitle, getFeedbackSubmittedBlock } = require("../utils/blocks/askAifredResultBlocks")
const { sentimentRepository } = require("../repositories/sentiment.repository")
const { chatMessageBlock } = require("../utils/blocks/askAifredAnythingBlocks")

async function askAlfredAnythingCommand({ ack, client, body }) {
  try {
    await ack()
    let private_metadata = { type: AskAnythingType.COMMAND }
    await client.views.open({
      trigger_id: body.trigger_id,
      view: getAskAnythingBlock({ private_metadata: JSON.stringify(private_metadata) }),
    })
  } catch (e) {
    console.log("Error Occurred in askAlfredAnythingCommand:", e)
  }
}

async function askAlfredAnythingShortcut({ ack, client, body, shortcut }) {
  try {
    await ack()
    let private_metadata

    // for a specific message
    if (body.type === "message_action")
      private_metadata = {
        channel: shortcut.channel.id,
        message: shortcut.message_ts,
        type: AskAnythingType.MESSAGE,
        thread: body.message.thread_ts || body.message.ts,
      }

    //Global command
    if (body.type === "shortcut") private_metadata = { type: AskAnythingType.GLOBAL }

    await client.views.open({
      trigger_id: shortcut.trigger_id,
      view: getAskAnythingBlock({ private_metadata: JSON.stringify(private_metadata) }),
    })
  } catch (e) {
    console.log("Error Occurred in askAlfredAnythingShortcut:", e)
  }
}

async function chatInAskAnything({ ack, client, userId }) {
  await ack()
  await client.chat.postEphemeral({
    user: userId,
    blocks: chatMessageBlock,
    token: process.env.SLACK_BOT_TOKEN,
    channel: userId,
  })
  return
}

async function askAlfredAnythingView({ ack, view, client, body }) {
  try {
    const private_metadata = JSON.parse(view.private_metadata)
    let selectedOption = view.state.values["/J01h"]
    selectedOption = selectedOption.radio_button_select.selected_option.value
    private_metadata.selectedOption = selectedOption

    let flowView
    switch (selectedOption) {
      case SelectedOption.ASK:
        flowView = getChannelSelectBlock({
          private_metadata: JSON.stringify(private_metadata),
          type: private_metadata.type,
          selectedOption,
        })
        break
      case SelectedOption.CHAT:
        await chatInAskAnything({ ack, client, userId: body.user.id })
        return
      case SelectedOption.CUSTOM_ACTIONS:
      case SelectedOption.ELABORATE:
      case SelectedOption.TRANSLATE:
        flowView = getChannelSelectBlock({
          private_metadata: JSON.stringify(private_metadata),
          type: private_metadata.type,
          selectedOption,
        })
        break
      case SelectedOption.REFINE:
      case SelectedOption.SUMMARIZE:
      default:
        flowView = getChannelSelectBlock({
          private_metadata: JSON.stringify(private_metadata),
          type: private_metadata.type,
        })
    }

    await ack({ response_action: "update", view: flowView })
  } catch (e) {
    console.log("Error Occurred in askAlfredAnythingView:", e)
  }
}

async function acknowledgeOnly({ ack }) {
  try {
    await ack()
  } catch (e) {
    console.log("Error Occurred in acknowledgeOnly:", e)
  }
}

async function thinkingView({ ack }) {
  try {
    await ack()
  } catch (e) {
    console.log("Error Occurred in thinkingView:", e)
  }
}

async function translationResultView({ ack, view, client, context, body }) {
  try {
    await ack()

    const private_metadata = JSON.parse(view.private_metadata)

    const blocks = []
    const element = body.view.state.values.rich_text_block.rich_text_input_action.rich_text_value
    blocks.push(element)

    if (!blocks.length) return

    if (private_metadata?.isFreeText) {
      await client.chat.postMessage({
        channel: body.user.id || "",
        blocks,
        token: context.userToken,
      })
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
    console.log("Error Occurred in translationResultView:", e)
  }
}

async function askAifredAnythingFeedbackActionDispatch({ ack, client, body, context, action }) {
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
        callback_id: "translation_answer_modal",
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
    console.log("Error Occurred in askAifredAnythingFeedbackActionDispatch:", e)
  }
}

module.exports = {
  askAlfredAnythingCommand,
  askAlfredAnythingShortcut,
  askAlfredAnythingView,
  translationResultView,
  acknowledgeOnly,
  thinkingView,
  AskAnythingType,
  askAifredAnythingFeedbackActionDispatch,
  chatInAskAnything,
}

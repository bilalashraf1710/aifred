const { getAskAnythingBlock } = require("../utils/blocks/askAifredAnythingBlocks")
const { getTranslateBlock } = require("../utils/blocks/translateBlocks")
const { sentimentRepository } = require("../repositories/sentiment.repository")
const { getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAnythingType } = require("../utils/enums/askAnything.enum")
const { dynamoDB } = require("../services/dynamo.service")
const { getAskBlocks } = require("../utils/blocks/askBlocks")
const { SelectedOption } = require("../utils/enums/askAnything.enum")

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

async function askAlfredAnythingView({ ack, client, body, view }) {
  try {
    const private_metadata = JSON.parse(view.private_metadata)
    let selectedOption = view.state.values["/J01h"]
    selectedOption = selectedOption.radio_button_select.selected_option.value
    private_metadata.selectedOption = selectedOption

    let flowView
    switch (selectedOption) {
      case SelectedOption.ASK:
        flowView = getAskBlocks()
        break
      case SelectedOption.CHAT:
      case SelectedOption.CUSTOM_ACTIONS:
      case SelectedOption.ELABORATE:
      case SelectedOption.TRANSLATE:
        flowView = getTranslateBlock({
          private_metadata: JSON.stringify(private_metadata),
          type: private_metadata.type,
        })
        break
      case SelectedOption.REFINE:
      case SelectedOption.SUMMARIZE:
      default:
        flowView = getTranslateBlock({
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

    //TODO: make response repo
    const responseElement = await dynamoDB.getItem("Responses-dev", { userId: body.user.id, ts: private_metadata.response })
    const blocks = JSON.parse(responseElement.Item.response)
    const item = {
      userId: context.userId,
      teamId: context.teamId,
      type: private_metadata.selectedOption,
      message: private_metadata.thread || getCurrentSlackTimestamp(),
      response: private_metadata.response,
      sentiment: view.state.values.feedback_select.feedback_action.selected_option.text.text,
    }

    await sentimentRepository.put(item)
    if (private_metadata?.isFreeText) {
      await client.chat.postMessage({
        channel: body.user.id || "",
        blocks: [{ type: "rich_text", elements: blocks }],
        token: context.userToken,
      })
      return
    }

    if (private_metadata.type === AskAnythingType.GLOBAL) {
      await client.chat.postMessage({
        channel: private_metadata.channel || "",
        blocks: [{ type: "rich_text", elements: blocks }],
        token: context.userToken,
      })
    } else {
      await client.chat.postMessage({
        channel: private_metadata.channel || "",
        blocks: [{ type: "rich_text", elements: blocks }],
        token: context.userToken,
        thread_ts: private_metadata.thread,
      })
    }
  } catch (e) {
    console.log("Error Occurred in translationResultView:", e)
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
}

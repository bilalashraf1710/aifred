const { getAskAnythingBlock } = require("../utils/blocks/askAifredAnythingBlocks")
const { getChannelSelectBlock } = require("../utils/blocks/translateBlocks")
const { getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAnythingType } = require("../utils/enums/askAnything.enum")
const { SelectedOption } = require("../utils/enums/askAnything.enum")
const { getResultTitle } = require("../utils/blocks/askAifredResultBlocks")
const { sentimentRepository } = require("../repositories/sentiment.repository")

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

async function askAlfredAnythingView({ ack, view }) {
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
function getAskAifredFeedbackText(selected_option) {
  switch (selected_option) {
    case "awesome":
      return "Wow, thanks so much! I’m thrilled to hear you found my assistance awesome! 😄"

    case "good":
      return "Thank you! I am glad to hear I was able to help well. Your feedback helps me keep improving!"

    case "okay":
      return "Thanks for letting me know! I am here to improve, so I appreciate your honesty."

    case "poor":
      return "I appreciate your feedback. I am sorry to hear I did not meet your expectations and will work on doing better."

    case "helpful":
      return "Thank you for your honesty. I will use your feedback to learn and improve. Let’s get it right next time!"
    default:
      return "Thanks for using me"
  }
}
async function askAifredAnythingFeedbackActionDispatch({ ack, client, body, context, action }) {
  await ack()

  const text = getAskAifredFeedbackText(action.selected_option.value)
  const block = {
    type: "context",
    elements: [
      {
        type: "mrkdwn",
        text,
      },
    ],
  }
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
      submit: {
        type: "plain_text",
        text: "Send As Me, Alfred",
      },
      close: {
        type: "plain_text",
        text: "Close",
      },
      blocks: body.view.blocks,
    },
  })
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
}

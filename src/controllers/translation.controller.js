const { getThinkingModal, getAskAifredAnswerModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { getFreeTextBlock, getSelectLanguageModal } = require("../utils/blocks/translateBlocks")
const { invokeAgainstTarget } = require("../services/langChain")
const { reverseOffsetSlackTimestamp, getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAnythingType, MessageContext } = require("../utils/enums/askAnything.enum")
const { dynamoDB } = require("../services/dynamo.service")
const { getAskBlocks } = require("../utils/blocks/askBlocks")
const { SelectedOption } = require("../utils/enums/askAnything.enum")
const { getThreadReplies, getAllThreads } = require("../services/message.service")
const { createRichText, createZeroMessageSection, getOuterElement, noDataView, updateView } = require("./ask.askAnything.controller")

async function channelSelectSubmission({ view, ack }) {
  try {
    const values = view.state.values
    const channel = values.channel_select.channel_select_action.selected_conversation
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
    console.log("Error Occurred in channelSelectSubmission:", e)
  }
}

async function translateFreeTextAction({ ack, client, body }) {
  try {
    await ack()

    const private_metadata = JSON.parse(body?.view?.private_metadata || "{}")
    private_metadata.isFreeText = true
    const freeTextView = getFreeTextBlock(JSON.stringify(private_metadata))

    await client.views.update({
      view_id: body.view.id,
      hash: body.view.hash,
      view: freeTextView,
    })
  } catch (e) {
    console.log("Error Occurred in translateFreeTextAction:", e)
  }
}

async function translateFreeTextView({ view, ack, body, client }) {
  try {
    const thinkingView = getThinkingModal()
    await ack({ response_action: "update", view: thinkingView })

    const values = view.state.values
    const text = values.nq6xx?.plain_text_input_action?.value
    const language = values.language_to.language_to_select.selected_option.text.text
    const ts = getCurrentSlackTimestamp()
    const private_metadata = JSON.parse(view?.private_metadata)
    const translation = await invokeAgainstTarget(
      { text: "" },
      [
        {
          user: "User",
          type: AskAnythingType.MESSAGE,
          ts,
          text,
          team: "0",
          thread_ts: getCurrentSlackTimestamp(),
        },
      ],
      "Translate",
      language
    )

    const newTranslation = translation.split("\n").filter((t) => t.length > 0)
    const elements = newTranslation.map((text) => createRichTextSection(text)[0])
    await dynamoDB.putItem("Responses-dev", {
      ts,
      userId: body.user.id,
      response: JSON.stringify(elements),
    })
    await updateView({ client, external_id: thinkingView.external_id, private_metadata, elements })
  } catch (e) {
    console.log("Error Occurred in translateFreeTextView:", e)
  }
}

const getTranslations = async (replies, language) => {
  const promises = replies.map((reply) => invokeAgainstTarget({ text: "" }, [reply], "Translate", language))
  return Promise.all(promises)
}

const createRichTextSection = (text) => [
  {
    type: "rich_text_section",
    elements: [
      {
        type: "text",
        text,
      },
    ],
  },
]

const getInnerElements = (replies, answer) => {
  let innerElement = []
  for (let i = 1; i < replies.length; i++) {
    innerElement.push(createRichText(replies[i].user, answer[i]))
  }
  return {
    type: "rich_text_list",
    elements: innerElement,
    indent: 1,
    style: "bullet",
  }
}

// const saveResponse = async (response, userId, private_metadata) => {
//   const ts = getCurrentSlackTimestamp()
//   await dynamoDB.putItem("Responses-dev", {
//     ts,
//     userId,
//     response: JSON.stringify(response),
//   })
// }

const translationShortcutHandler = async ({ client, context, private_metadata, userId, external_id }) => {
  const replies = await getThreadReplies({ client, token: context.userToken, private_metadata })

  const answer = await getTranslations(replies, private_metadata.language)
  const elements = getOuterElement(replies[0].user, answer[0])
  const innerElement = getInnerElements(replies, answer)
  elements.push(innerElement)

  await updateView({ client, external_id, private_metadata, elements })
}

const last7DaysHandler = async ({ client, context, private_metadata, userId, external_id }) => {
  const ts = reverseOffsetSlackTimestamp(getCurrentSlackTimestamp(), 604800)
  const conversation = await client.conversations.history({
    token: context.userToken,
    channel: private_metadata.channel,
    oldest: ts,
    inclusive: true,
  })

  if (!conversation.messages.length) {
    const noMessages = createZeroMessageSection("No Messages in the last 7 days")
    await updateView({ client, external_id, private_metadata, elements: noMessages })
  } else {
    conversation.messages.reverse()
    const promises = conversation.messages.map((message) =>
      invokeAgainstTarget({ text: "" }, [message], "Translate", private_metadata.language)
    )
    const newTranslation = await Promise.all(promises)
    let count = -1
    const elements = newTranslation.map((text) => {
      count++
      return createRichText(conversation.messages[count].user, text)
    })
    await updateView({ client, external_id, private_metadata, elements })
  }
}

const unreadAndLatestHandler = async ({ client, private_metadata, conversation, external_id, userId }) => {
  if (!conversation.messages.length) {
    await noDataView({ client, external_id, private_metadata })
  } else {
    conversation.messages.reverse()

    const replies = await getAllThreads({ conversation, client, channel: private_metadata.channel })

    const promisesArray = replies.map((reply) =>
      reply.messages.map((message) => invokeAgainstTarget({ text: "" }, [message], "Translate", private_metadata.language))
    )

    let count = -1
    const elements = []
    for (const arr of promisesArray) {
      count++
      const translations = await Promise.all(arr)
      const outerElement = getOuterElement(replies[count].messages[0].user, translations[0])[0]

      let innerElement = []
      for (let i = 1; i < translations.length; i++) {
        innerElement.push(createRichText(replies[count].messages[i].user, translations[i]))
      }
      elements.push(outerElement, {
        type: "rich_text_list",
        elements: innerElement,
        indent: 1,
        style: "bullet",
      })
    }

    await updateView({ client, external_id, private_metadata, elements })
  }
}

async function selectLanguageView({ view, ack, body, client, context }) {
  try {
    const thinkingView = getThinkingModal()
    await ack({ response_action: "update", view: thinkingView })

    const language = view.state.values.language_to.language_to_select.selected_option.text.text
    const private_metadata = JSON.parse(view.private_metadata)
    private_metadata.language = language

    if (private_metadata.type === AskAnythingType.MESSAGE) {
      await translationShortcutHandler({ client, context, private_metadata, userId: body.user.id, external_id: thinkingView.external_id })
    } else {
      if (private_metadata.messageContext === MessageContext.UNREAD_MESSAGES) {
        const result = await client.conversations.info({
          channel: private_metadata.channel,
          token: context.userToken,
        })

        const conversation = await client.conversations.history({
          token: context.userToken,
          channel: private_metadata.channel,
          oldest: result.channel.last_read,
          inclusive: false,
        })

        await unreadAndLatestHandler({
          client,
          private_metadata,
          conversation,
          external_id: thinkingView.external_id,
          userId: body.user.id,
        })
      } else if (private_metadata.messageContext === MessageContext.LAST_7_DAYS) {
        await last7DaysHandler({ client, context, private_metadata, userId: body.user.id, external_id: thinkingView.external_id })
      } else if (private_metadata.messageContext === MessageContext.LATEST_MESSAGES) {
        let conversation = await client.conversations.history({
          token: context.userToken,
          channel: private_metadata.channel,
          limit: 5,
          inclusive: true,
        })

        await unreadAndLatestHandler({
          client,
          private_metadata,
          conversation,
          external_id: thinkingView.external_id,
          userId: body.user.id,
        })
      }
    }
  } catch (e) {
    console.log("Error Occurred in selectLanguageView:", e)
  }
}

module.exports = {
  channelSelectSubmission,
  translateFreeTextAction,
  translateFreeTextView,
  selectLanguageView,
  MessageContext,
}

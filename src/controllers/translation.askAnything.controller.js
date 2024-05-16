const { getThinkingModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { getFreeTextBlock } = require("../utils/blocks/translateBlocks")
const { invokeAgainstTarget } = require("../services/langChain")
const { reverseOffsetSlackTimestamp, getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAnythingType, MessageContext } = require("../utils/enums/askAnything.enum")
const { dynamoDB } = require("../services/dynamo.service")
const { getThreadReplies, getAllThreads } = require("../services/message.service")
const { createRichText, getOuterElement, noDataView, updateView } = require("../utils/askAifredAnything/index")
const { aaaMetaRepository } = require("../repositories/aaa-meta.repository")

async function translationFreeTextActionDispatch({ ack, client, body, view }) {
  try {
    await ack()
    const private_metadata = JSON.parse(body?.view?.private_metadata || "{}")
    const channel = body?.view?.state?.values?.aaa_channel_select?.channel_select_action?.selected_conversation

    private_metadata.isFreeText = true
    private_metadata.channel = channel

    const freeTextView = getFreeTextBlock(private_metadata)

    await client.views.update({
      view_id: body.view.id,
      hash: body.view.hash,
      view: freeTextView,
    })
  } catch (e) {
    console.log("Error Occurred in translationFreeTextActionDispatch:", e)
  }
}

async function translationFreeTextSubmissionHandler({ view, ack, body, client }) {
  try {
    const thinkingView = getThinkingModal()
    await ack({ response_action: "update", view: thinkingView })

    const values = view.state.values
    const text = values.free_text?.plain_text_input_action?.value
    const language = values.language_to.language_to_select.selected_option.text.text
    const ts = getCurrentSlackTimestamp()
    const private_metadata = JSON.parse(view?.private_metadata)

    await aaaMetaRepository.update({ userId: body.user.id }, { language })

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
    const elements = newTranslation.map((text) => translationCreateRichTextSection(text)[0])
    await dynamoDB.putItem("Responses-dev", {
      ts,
      userId: body.user.id,
      response: JSON.stringify(elements),
    })
    await updateView({ client, external_id: thinkingView.external_id, private_metadata, elements })
  } catch (e) {
    console.log("Error Occurred in translationFreeTextSubmissionHandler:", e)
  }
}

const translationGenerateAnswers = async (replies, language) => {
  const promises = replies.map((reply) => invokeAgainstTarget({ text: "" }, [reply], "Translate", language))
  return Promise.all(promises)
}

const translationCreateRichTextSection = (text) => [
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

const translationCreateNestedListElements = (replies, answer) => {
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

  const answer = await translationGenerateAnswers(replies, private_metadata.language)
  const elements = getOuterElement(replies[0].user, answer[0])
  const innerElement = translationCreateNestedListElements(replies, answer)
  elements.push(innerElement)

  await updateView({ client, external_id, private_metadata, elements })
}

const translationLast7DaysHandler = async ({ client, context, private_metadata, userId, external_id }) => {
  const ts = reverseOffsetSlackTimestamp(getCurrentSlackTimestamp(), 604800)
  const conversation = await client.conversations.history({
    token: context.userToken,
    channel: private_metadata.channel,
    oldest: ts,
    inclusive: true,
  })

  if (!conversation.messages.length) await noDataView({ client, external_id, private_metadata })
  else {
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

const translationUnreadAndLatestHandler = async ({ client, private_metadata, conversation, external_id, userId }) => {
  if (!conversation.messages.length) await noDataView({ client, external_id, private_metadata })
  else {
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

async function translationGenerateResults({ view, ack, body, client, context }) {
  try {
    const thinkingView = getThinkingModal()
    await ack({ response_action: "update", view: thinkingView })

    const language = view.state.values.language_to.language_to_select.selected_option.text.text
    const private_metadata = JSON.parse(view.private_metadata)
    private_metadata.language = language

    await aaaMetaRepository.update(
      { userId: body.user.id },
      {
        language,
        messageContext: private_metadata.messageContext,
      }
    )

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

        await translationUnreadAndLatestHandler({
          client,
          private_metadata,
          conversation,
          external_id: thinkingView.external_id,
          userId: body.user.id,
        })
      } else if (private_metadata.messageContext === MessageContext.LAST_7_DAYS) {
        await translationLast7DaysHandler({
          client,
          context,
          private_metadata,
          userId: body.user.id,
          external_id: thinkingView.external_id,
        })
      } else if (private_metadata.messageContext === MessageContext.LATEST_MESSAGES) {
        let conversation = await client.conversations.history({
          token: context.userToken,
          channel: private_metadata.channel,
          limit: 5,
          inclusive: true,
        })

        await translationUnreadAndLatestHandler({
          client,
          private_metadata,
          conversation,
          external_id: thinkingView.external_id,
          userId: body.user.id,
        })
      }
    }
  } catch (e) {
    console.log("Error Occurred in translationGenerateResults:", e)
  }
}

module.exports = {
  translationFreeTextActionDispatch,
  translationFreeTextSubmissionHandler,
  translationGenerateResults,
  MessageContext,
}

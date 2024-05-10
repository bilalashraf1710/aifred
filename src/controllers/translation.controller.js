const { getThinkingModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { getFreeTextBlock, getSelectLanguageModal } = require("../utils/blocks/translateBlocks")
const { invokeAgainstTarget } = require("../services/langChain")
const { reverseOffsetSlackTimestamp, getCurrentSlackTimestamp } = require("../utils/slack")
const { getAskAifredAnswerModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { AskAnythingType, MessageContext } = require("../utils/enums/askAnything.enum")
const { dynamoDB } = require("../services/dynamo.service")

async function translateView({ view, ack }) {
  try {
    const values = view.state.values
    const channel = values.channel_select.channel_select_action.selected_conversation
    const messageContext = values.message_context.message_context_action.selected_option.value
    const private_metadata = JSON.parse(view?.private_metadata)
    private_metadata.channel = channel
    private_metadata.messageContext = messageContext
    await ack({
      response_action: "update",
      view: getSelectLanguageModal({ private_metadata: JSON.stringify(private_metadata) }),
    })
  } catch (e) {
    console.log("Error Occurred in translateView:", e)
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
    private_metadata.response = ts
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

    await client.views.update({
      external_id: thinkingView.external_id,
      view: getAskAifredAnswerModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
    })
  } catch (e) {
    console.log("Error Occurred in translateFreeTextView:", e)
  }
}

const getTranslations = async (replies, language) => {
  const promises = replies.map((reply) => invokeAgainstTarget({ text: "" }, [reply], "Translate", language))
  return Promise.all(promises)
}

const createRichText = (user_id, text) => {
  return {
    type: "rich_text_section",
    elements: [
      //     {
      //       type: "user",
      //       user_id,
      //     },
      {
        type: "text",
        text: ` - ${text}\n`,
      },
    ],
  }
}

const createZeroMessageSection = (text) => {
  return [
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
}

const createRichTextSection = (text) => {
  return [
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
}

const getOuterElement = (user_id, text) => createRichText(user_id, text)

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

const saveResponse = async (response, userId, private_metadata) => {
  const ts = getCurrentSlackTimestamp()
  private_metadata.response = ts
  await dynamoDB.putItem("Responses-dev", {
    ts,
    userId,
    response: JSON.stringify(response),
  })
}

const translationShortcutHandler = async ({ client, context, private_metadata, userId, external_id }) => {
  const result = await client.conversations.replies({
    token: context.userToken,
    channel: private_metadata.channel,
    ts: private_metadata.thread,
    inclusive: true,
  })

  const replies =
    private_metadata.messageContext === MessageContext.MESSAGE_AND_RESPONSE
      ? result.messages.filter((reply) => reply.ts >= private_metadata.message)
      : result.messages.filter((reply) => reply.ts === private_metadata.message)

  const answer = await getTranslations(replies, private_metadata.language)
  const outerElement = getOuterElement(replies[0].user, answer[0])
  const innerElement = getInnerElements(replies, answer)
  const elements = []
  elements.push(outerElement, innerElement)
  await saveResponse(elements, userId, private_metadata)
  await client.views.update({
    external_id,
    view: getAskAifredAnswerModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
  })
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

    await saveResponse(noMessages, userId, private_metadata)
    await client.views.update({
      external_id,
      view: getAskAifredAnswerModal(noMessages, JSON.stringify(private_metadata), private_metadata.selectedOption),
    })
  } else {
    const promises = conversation.messages.map((message) =>
      invokeAgainstTarget({ text: "" }, [message], "Translate", private_metadata.language)
    )
    const newTranslation = await Promise.all(promises)
    let count = -1
    const elements = newTranslation.map((text) => {
      count++
      return createRichText(conversation.messages[count].user, text)
    })

    await saveResponse(elements, userId, private_metadata)
    await client.views.update({
      external_id,
      view: getAskAifredAnswerModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
    })
  }
}

const unreadAndLatestHandler = async ({ client, private_metadata, conversation, external_id, userId }) => {
  if (!conversation.messages.length) {
    const noData =
      private_metadata.messageContext === MessageContext.LATEST_MESSAGES
        ? createZeroMessageSection("No Latest Messages")
        : createZeroMessageSection("No unread Messages")

    await saveResponse(noData, userId, private_metadata)
    await client.views.update({
      external_id,
      view: getAskAifredAnswerModal(noData, JSON.stringify(private_metadata), private_metadata.selectedOption),
    })
  } else {
    const promises = conversation.messages.map((message) =>
      client.conversations.replies({
        token: process.env.SLACK_BOT_TOKEN,
        channel: private_metadata.channel,
        ts: message.ts,
      })
    )
    const replies = await Promise.all(promises)
    const promisesArray = replies.map((reply) =>
      reply.messages.map((message) => invokeAgainstTarget({ text: "" }, [message], "Translate", private_metadata.language))
    )

    let count = -1
    const elements = []
    for (const arr of promisesArray) {
      count++
      const translations = await Promise.all(arr)
      const outerElement = getOuterElement(replies[count].messages[0].user, translations[0])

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

    await saveResponse(elements, userId, private_metadata)
    await client.views.update({
      external_id,
      view: getAskAifredAnswerModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
    })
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

        unreadAndLatestHandler({ client, private_metadata, conversation, external_id: thinkingView.external_id, userId: body.user.id })
      } else if (private_metadata.messageContext === MessageContext.LAST_7_DAYS) {
        last7DaysHandler({ client, context, private_metadata, userId: body.user.id, external_id: thinkingView.external_id })
      } else if (private_metadata.messageContext === MessageContext.LATEST_MESSAGES) {
        let conversation = await client.conversations.history({
          token: context.userToken,
          channel: private_metadata.channel,
          limit: 5,
          inclusive: true,
        })

        unreadAndLatestHandler({ client, private_metadata, conversation, external_id: thinkingView.external_id, userId: body.user.id })
      }
    }
  } catch (e) {
    console.log("Error Occurred in selectLanguageView:", e)
  }
}

module.exports = {
  translateView,
  translateFreeTextAction,
  translateFreeTextView,
  selectLanguageView,
  MessageContext,
}

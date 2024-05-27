const { getFreeTextBlock } = require("../../utils/blocks/askAnything/translateBlocks")
const { invokeAgainstTarget } = require("../../services/langChain")
const { reverseOffsetSlackTimestamp, getCurrentSlackTimestamp } = require("../../utils/slack")
const { AskAnythingType, MessageContext } = require("../../utils/enums/askAnything.enum")
const { dynamoDB } = require("../../services/dynamo.service")
const { getThreadReplies, getAllThreads } = require("../../services/message.service")
const { createRichText, getOuterElement, noDataView, updateView, createZeroMessageSection } = require("../../utils/askAifredAnything/index")
const { showThinkingModalAndUpdateContext } = require(".")
const requireText = require("require-text")
const translatePrompt = requireText("../../assets/prompts/ask/translatePrompt.txt", require)

async function translationFreeTextActionDispatch({ ack, client, body, view }) {
  try {
    await ack()
    const channel = body?.view?.state?.values?.channel_select?.channel_select_action?.selected_conversation

    const pm = JSON.parse(body?.view?.private_metadata || "{}")
    const private_metadata = JSON.stringify({ ...pm, isFreeText: true, channel })

    const view = getFreeTextBlock(private_metadata, pm.metaLanguage)
    await client.views.update({ view_id: body.view.id, hash: body.view.hash, view })
  } catch (e) {
    console.log("Error Occurred in translationFreeTextActionDispatch:", e)
  }
}

async function translationFreeTextSubmissionHandler({ view, ack, body, client, context }) {
  try {
    const values = view.state.values
    const text = values.free_text?.plain_text_input_action?.value
    const language = values.language_to.language_to_select.selected_option.text.text

    const ts = getCurrentSlackTimestamp()
    const private_metadata = JSON.parse(view?.private_metadata)

    const external_id = await showThinkingModalAndUpdateContext({
      ack,
      userId: body.user.id,
      metaPayload: { language },
    })
    const messageContext = [{ user: "User", type: AskAnythingType.MESSAGE, ts, text, team: "0", thread_ts: getCurrentSlackTimestamp() }]
    const translation = await invokeAgainstTarget(translatePrompt, { context: messageContext, input: language })
    const newTranslation = translation.split("\n").filter((t) => t.length > 0)
    const elements = newTranslation.map((text) => createZeroMessageSection(text))

    await dynamoDB.putItem("Responses-dev", { ts, userId: body.user.id, response: JSON.stringify(elements) })

    await updateView({ client, external_id, private_metadata, elements, token: context.userToken })
  } catch (e) {
    console.log("Error Occurred in translationFreeTextSubmissionHandler:", e)
  }
}

const translationGenerateAnswers = async (replies, language) => {
  const promises = replies.map((reply) => invokeAgainstTarget(translatePrompt, { context: [reply], input: language }))
  return Promise.all(promises)
}

const translationCreateNestedListElements = (replies, answer) => {
  let innerElement = []
  for (let i = 1; i < replies.length; i++) {
    innerElement.push(createRichText(replies[i].user, answer[i]))
  }
  return { type: "rich_text_list", elements: innerElement, indent: 1, style: "bullet" }
}

const translationShortcutHandler = async ({ client, context, private_metadata, userId, external_id }) => {
  const replies = await getThreadReplies({ client, token: context.userToken, private_metadata })

  const answer = await translationGenerateAnswers(replies, private_metadata.language)
  const elements = getOuterElement(replies[0].user, answer[0])
  const innerElement = translationCreateNestedListElements(replies, answer)
  elements.push(innerElement)

  await updateView({ client, external_id, private_metadata, elements, token: context.userToken })
}

const translationLast7DaysHandler = async ({ client, context, private_metadata, userId, external_id }) => {
  const ts = reverseOffsetSlackTimestamp(getCurrentSlackTimestamp(), 604800)
  const conversation = await client.conversations.history({
    token: context.userToken,
    channel: private_metadata.channel,
    oldest: ts,
    inclusive: true,
  })

  if (!conversation.messages.length) await noDataView({ client, external_id, private_metadata, token: context.userToken })
  else {
    conversation.messages.reverse()

    const promises = conversation.messages.map((message) =>
      invokeAgainstTarget(translatePrompt, { context: [message], input: private_metadata.language })
    )

    const newTranslation = await Promise.all(promises)
    const elements = newTranslation.map((text, ind) => createRichText(conversation.messages[ind].user, text))

    await updateView({ client, external_id, private_metadata, elements, token: context.userToken })
  }
}

const translationUnreadAndLatestHandler = async ({ client, private_metadata, conversation, external_id, context }) => {
  if (!conversation.messages.length) await noDataView({ client, external_id, private_metadata, token: context.userToken })
  else {
    conversation.messages.reverse()

    const replies = await getAllThreads({ conversation, client, channel: private_metadata.channel, token: context.userToken })

    const promisesArray = replies.map((reply) =>
      reply.messages.map((message) => invokeAgainstTarget(translatePrompt, { context: [message], input: private_metadata.language }))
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
      elements.push(outerElement, { type: "rich_text_list", elements: innerElement, indent: 1, style: "bullet" })
    }

    await updateView({ client, external_id, private_metadata, elements, token: context.userToken })
  }
}

async function translationGenerateResults({ view, ack, body, client, context }) {
  try {
    const language = view.state.values.language_to.language_to_select.selected_option.text.text
    const private_metadata = JSON.parse(view.private_metadata)
    private_metadata.language = language

    const userId = body.user.id

    const external_id = await showThinkingModalAndUpdateContext({
      ack,
      userId: body.user.id,
      metaPayload: { language, messageContext: private_metadata.messageContext },
    })

    if (private_metadata.type === AskAnythingType.MESSAGE) {
      await translationShortcutHandler({ client, context, private_metadata, userId, external_id })
    } else {
      if (private_metadata.messageContext === MessageContext.UNREAD_MESSAGES) {
        const result = await client.conversations.info({ channel: private_metadata.channel, token: context.userToken })
        const oldest = result.channel.last_read
        const conversation = await client.conversations.history({
          token: context.userToken,
          channel: private_metadata.channel,
          oldest,
          inclusive: false,
        })

        await translationUnreadAndLatestHandler({ client, private_metadata, conversation, external_id, context })
      } else if (private_metadata.messageContext === MessageContext.LAST_7_DAYS) {
        await translationLast7DaysHandler({ client, context, private_metadata, userId, external_id })
      } else if (private_metadata.messageContext === MessageContext.LATEST_MESSAGES) {
        const conversation = await client.conversations.history({
          token: context.userToken,
          channel: private_metadata.channel,
          limit: process.env.AAA_LATEST_MESSAGES || 5,
          inclusive: true,
        })

        await translationUnreadAndLatestHandler({ client, private_metadata, conversation, external_id, context })
      }
    }
  } catch (error) {
    console.log("translationGenerateResults - Error:", error)
  }
}

module.exports = {
  translationFreeTextActionDispatch,
  translationFreeTextSubmissionHandler,
  translationGenerateResults,
  MessageContext,
}

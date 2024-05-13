const { getThinkingModal, getAskAifredAnswerModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { invokeAgainstTarget } = require("../services/langChain")
const { reverseOffsetSlackTimestamp, getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAnythingType, MessageContext } = require("../utils/enums/askAnything.enum")
const { getAskBlocks } = require("../utils/blocks/askBlocks")
const { getThreadReplies, getAllThreads } = require("../services/message.service")
const { chatInAskAnything } = require("./askAnything.controller")

const getOuterElement = (user_id, text) => [createRichText(user_id, text)]

const createRichText = (user_id, text) => ({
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
})

const createZeroMessageSection = (text) => [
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

const updateView = async ({ client, external_id, elements, private_metadata }) => {
  await client.views.update({
    external_id,
    view: getAskAifredAnswerModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
  })
}

const shortcutHandler = async ({ client, context, private_metadata, userId, external_id }) => {
  const replies = await getThreadReplies({ client, token: context.userToken, private_metadata })
  const elements = await getResult({ messages: replies, question: private_metadata.question, userId: replies[0].user })
  await updateView({ client, external_id, elements, private_metadata })
}

const noDataView = async ({ private_metadata, client, external_id }) => {
  const noData =
    private_metadata.messageContext === MessageContext.LATEST_MESSAGES
      ? createZeroMessageSection("No Latest Messages")
      : private_metadata.messageContext === MessageContext.UNREAD_MESSAGES
        ? createZeroMessageSection("No unread Messages")
        : createZeroMessageSection("No Messages in the last 7 days")

  await updateView({ client, external_id, private_metadata, elements: noData })
}

const unreadAndLatestHandler = async ({ client, private_metadata, conversation, external_id, userId }) => {
  if (!conversation.messages.length) {
    await noDataView({ client, external_id, private_metadata })
  } else {
    conversation.messages.reverse()

    const replies = await getAllThreads({ conversation, client, channel: private_metadata.channel })
    // TODO: try to do this with reduce method
    const messages = []
    replies.forEach((reply) => {
      messages.push(...reply.messages)
    })
    const elements = await getResult({ messages, question: private_metadata.question, userId: replies[0].user })

    await updateView({ client, external_id, elements, private_metadata })
  }
}
const getResult = async ({ messages, question, userId }) => {
  const answer = await invokeAgainstTarget({ text: "" }, messages, "AskInAskAnything", question)
  return getOuterElement(userId, answer)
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
    await noDataView({ client, external_id, private_metadata })
  } else {
    conversation.messages.reverse()

    const elements = await getResult({
      messages: conversation.messages,
      question: private_metadata.question,
      userId: conversation.messages[0].user,
    })

    await updateView({ client, external_id, elements, private_metadata })
  }
}

async function askFlowSubmission({ client, context, ack, view, body }) {
  try {
    const thinkingView = getThinkingModal()
    await ack({ response_action: "update", view: thinkingView })

    const question = view.state.values.question_input.question_input_action.value

    const private_metadata = JSON.parse(view.private_metadata)
    private_metadata.question = question
    if (private_metadata.type === AskAnythingType.MESSAGE) {
      shortcutHandler({ client, context, private_metadata, userId: body.user.id, external_id: thinkingView.external_id })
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
      } else if (private_metadata.messageContext === MessageContext.LAST_7_DAYS) {
        await last7DaysHandler({ client, context, private_metadata, userId: body.user.id, external_id: thinkingView.external_id })
      }
    }
  } catch (e) {
    console.log("ERROR OCCURRED IN askFlowSubmission: ", e)
  }
}

const askAgainActionDispatch = async ({ ack, body, client }) => {
  try {
    await ack()
    const external_id = "translation_result"
    await client.views.update({
      external_id,
      view: getAskBlocks({ private_metadata: body.view.private_metadata }),
    })
  } catch (e) {
    console.log("ERROR OCCURRED IN askAgainActionDispatch: ", e)
  }
}

async function chatActionAskDispatch({ ack, body, client }) {
  try {
    chatInAskAnything({ ack, client, userId: body.user.id })
  } catch (e) {
    console.log("ERROR OCCURRED IN chatActionAskDispatch: ", e)
  }
}

module.exports = {
  askFlowSubmission,
  chatActionAskDispatch,
  askAgainActionDispatch,
  createRichText,
  createZeroMessageSection,
  getOuterElement,
  noDataView,
  updateView,
}

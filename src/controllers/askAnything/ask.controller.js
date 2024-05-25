const { AllMiddlewareArgs, SlackActionMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { chatMessageBlock } = require("../../utils/blocks/askAnything/askAifredAnythingBlocks")
const { invokeAgainstTarget } = require("../../services/langChain")
const { reverseOffsetSlackTimestamp, getCurrentSlackTimestamp } = require("../../utils/slack")
const { AskAnythingType, MessageContext } = require("../../utils/enums/askAnything.enum")
const { getAskModal } = require("../../utils/blocks/askAnything/askBlocks")
const { getThreadReplies, getAllThreads } = require("../../services/message.service")
const { getOuterElement, noDataView, updateView } = require("../../utils/askAifredAnything/index")
const { showThinkingModalAndUpdateContext } = require(".")
const requireText = require("require-text")
const askInAskAnythingPrompt = requireText("../../assets/prompts/ask/askPrompt.txt", require)

const askShortcutHandler = async ({ client, context, private_metadata, userId, external_id }) => {
  const replies = await getThreadReplies({ client, token: context.userToken, private_metadata })
  const elements = await askGetResults({ messages: replies, question: private_metadata.question, userId: replies[0].user })
  await updateView({ client, external_id, elements, private_metadata, token: context.userToken })
}

const askGetResults = async ({ messages, question, userId }) => {
  const answer = await invokeAgainstTarget(askInAskAnythingPrompt, { context: messages, input: question })
  return getOuterElement(userId, answer)
}

const askUnreadAndLatestHandler = async ({ client, private_metadata, conversation, external_id, context }) => {
  if (!conversation.messages.length) {
    await noDataView({ client, external_id, private_metadata, token: context.userToken })
  } else {
    conversation.messages.reverse()

    const replies = await getAllThreads({ conversation, client, channel: private_metadata.channel, token: context.botToken })

    const messages = replies.reduce((accumulator, currentObject) => [...accumulator, ...currentObject.messages], [])
    const elements = await askGetResults({ messages, question: private_metadata.question, userId: replies[0].user })

    await updateView({ client, external_id, elements, private_metadata, token: context.userToken })
  }
}

const askLast7DaysHandler = async ({ client, context, private_metadata, userId, external_id }) => {
  const ts = reverseOffsetSlackTimestamp(getCurrentSlackTimestamp(), 604800)
  const conversation = await client.conversations.history({
    token: context.userToken,
    channel: private_metadata.channel,
    oldest: ts,
    inclusive: true,
  })

  if (!conversation.messages.length) {
    await noDataView({ client, external_id, private_metadata, token: context.userToken })
  } else {
    conversation.messages.reverse()

    const elements = await askGetResults({
      messages: conversation.messages,
      question: private_metadata.question,
      userId: conversation.messages[0].user,
    })

    await updateView({ client, external_id, elements, private_metadata, token: context.userToken })
  }
}

/**
 *
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} param0
 */
async function askFlowSubmission({ client, context, ack, view, body }) {
  try {
    const question = view.state.values.question_input.question_input_action.value

    const private_metadata = JSON.parse(view.private_metadata)
    private_metadata.question = question

    const external_id = await showThinkingModalAndUpdateContext({
      ack,
      userId: body.user.id,
      metaPayload: { messageContext: private_metadata.messageContext },
    })

    if (private_metadata.type === AskAnythingType.MESSAGE) {
      await askShortcutHandler({ client, context, private_metadata, userId: body.user.id, external_id })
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
        await askUnreadAndLatestHandler({
          client,
          private_metadata,
          conversation,
          external_id,
          userId: body.user.id,
          context,
        })
      } else if (private_metadata.messageContext === MessageContext.LATEST_MESSAGES) {
        let conversation = await client.conversations.history({
          token: context.userToken,
          channel: private_metadata.channel,
          limit: process.env.AAA_LATEST_MESSAGES || 5,
          inclusive: true,
        })

        await askUnreadAndLatestHandler({
          client,
          private_metadata,
          conversation,
          external_id,
          userId: body.user.id,
          context,
        })
      } else if (private_metadata.messageContext === MessageContext.LAST_7_DAYS) {
        await askLast7DaysHandler({ client, context, private_metadata, userId: body.user.id, external_id })
      }
    }
  } catch (error) {
    console.log("askFlowSubmission - Error: ", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} param
 */
const askAgainActionDispatch = async ({ ack, body, client }) => {
  try {
    await ack()

    const view = getAskModal(body.view.private_metadata)
    await client.views.update({ external_id: "aaa_result_modal_external_id", view })
  } catch (error) {
    console.log("askAgainActionDispatch - Error: ", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} param
 */
async function askChatActionDispatch({ ack, body, client }) {
  try {
    await ack()
    const userId = body.user.id

    await client.chat.postEphemeral({ user: userId, blocks: [chatMessageBlock], channel: userId })
  } catch (error) {
    console.log("askChatActionDispatch - Error: ", error)
  }
}

module.exports = { askFlowSubmission, askChatActionDispatch, askAgainActionDispatch }

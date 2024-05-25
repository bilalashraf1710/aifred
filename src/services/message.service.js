const { MessageContext, AskAnythingType } = require("../utils/enums/askAnything.enum")
const { reverseOffsetSlackTimestamp, getCurrentSlackTimestamp, SlackTimestamp } = require("../utils/slack")

const { WebClient } = require("@slack/web-api")
const { MessageElement: ConvHistoryMessage } = require("@slack/web-api/dist/response/ConversationsHistoryResponse")
const { MessageElement: ConvRepliesMessage } = require("@slack/web-api/dist/response/ConversationsRepliesResponse")

const SEVEN_DAYS_IN_SECONDS = 7 * 24 * 60 * 60

const getThreadReplies = async ({ client, token, private_metadata }) => {
  const result = await client.conversations.replies({
    token,
    channel: private_metadata.channel,
    ts: private_metadata.thread,
    inclusive: true,
  })

  return private_metadata.messageContext === MessageContext.MESSAGE_AND_RESPONSE
    ? result.messages.filter((reply) => reply.ts >= private_metadata.message)
    : result.messages.filter((reply) => reply.ts === private_metadata.message)
}

const getAllThreads = async ({ conversation, client, channel, token }) => {
  const promises = conversation.messages.map((message) => client.conversations.replies({ channel, token, ts: message.ts }))
  return Promise.all(promises)
}

/**
 * @typedef {object} MessageParam
 * @property {WebClient} client
 * @property {string} token
 * @property {string} channel
 * @property {SlackTimestamp | undefined} messageTS
 * @property {SlackTimestamp | undefined} threadTS
 */

/**
 * @description get the current message
 * @param {MessageParam} MessageParam
 * @returns {Promise<{ message: ConvHistoryMessage }>}
 */
async function getMessageOrResponse({ client, token, channel, messageTS }) {
  const ts = messageTS ?? ""
  const result = await client.conversations.replies({ token, channel, ts, limit: 1, inclusive: true })
  return [result.messages[0]]
}

/**
 * @description get the current message and its replies
 * @param {MessageParam} MessageParam
 * @returns {Promise<{ message: ConvHistoryMessage, replies: ConvRepliesMessage[] }>}
 */
async function getMessagesWithReplies({ client, token, channel, messageTS }) {
  const ts = messageTS ?? ""
  const result = await client.conversations.replies({ token, channel, ts, inclusive: true })

  const [message, ...replies] = result.messages
  return [message, replies]
}

/**
 * @description get messages and their replies from last 7 days
 * @param {MessageParam} MessageParam
 * @returns {Promise<{ message: ConvHistoryMessage, replies: ConvRepliesMessage[] }[]>}
 */
async function getLastSevenDayMessages({ client, token, channel }) {
  const ts = reverseOffsetSlackTimestamp(getCurrentSlackTimestamp(), SEVEN_DAYS_IN_SECONDS)
  const conversation = await client.conversations.history({ token, channel, oldest: ts, inclusive: true })

  if (!conversation.messages.length) return undefined

  const messages = conversation.messages.reverse()
  return messages.map((message) => [message])
}

/**
 * @description get unread messages and their replies
 * @param {MessageParam} MessageParam
 * @returns {Promise<{ message: ConvHistoryMessage, replies: ConvRepliesMessage[] }[]>}
 */
async function getUnreadMessagesWithReplies({ client, token, channel }) {
  const result = await client.conversations.info({ channel, token })

  const oldest = result.channel.last_read
  const conversation = await client.conversations.history({ token, channel, oldest, inclusive: false })

  if (!conversation.messages || conversation.messages.length === 0) return undefined

  const messages = conversation.messages.reverse()

  // const promises = messages.map((message) => client.conversations.replies({ channel, ts: message.ts }))
  const messageContext = MessageContext.MESSAGE_AND_RESPONSE
  const promises = messages.map(({ ts }) => getMessagesWithReplies({ client, token, channel, threadTS: ts, messageTS: ts, messageContext }))
  return await Promise.all(promises)
}

/**
 * @description get latest (~ 5) messages and their replies
 * @param {MessageParam} MessageParam
 * @returns {Promise<{ message: ConvHistoryMessage, replies: ConvRepliesMessage[] }[]>}
 */
async function getLatestMessagesWithReplies({ client, token, channel }) {
  const conversation = await client.conversations.history({ token, channel, limit: process.env.AAA_LATEST_MESSAGES || 5, inclusive: true })

  if (conversation.messages.length === 0) return undefined

  const messages = conversation.messages.reverse()

  // const promises = messages.map((message) => client.conversations.replies({ channel, ts: message.ts }))
  const messageContext = MessageContext.MESSAGE_AND_RESPONSE
  const promises = messages.map(({ ts }) => getMessagesWithReplies({ client, token, channel, threadTS: ts, messageTS: ts, messageContext }))
  return await Promise.all(promises)
}

/**
 *
 * @param {object} param0
 * @param {AskAnythingType} type
 * @param {MessageContext} messageContext
 */
async function getMessagesFromContext({ client, token, private_metadata }) {
  const { channel, thread, message, messageContext } = private_metadata

  switch (messageContext) {
    case MessageContext.THIS_MESSAGE:
      // Note: for parent message - we use the threadTS of the message/response
      return getMessageOrResponse({ client, token, channel, messageTS: thread })
    case MessageContext.THIS_RESPONSE:
      return getMessageOrResponse({ client, token, channel, messageTS: message })
    case MessageContext.MESSAGE_AND_RESPONSE:
      return getMessagesWithReplies({ client, token, channel, messageTS: thread })
    case MessageContext.UNREAD_MESSAGES:
      return getUnreadMessagesWithReplies({ client, token, channel })
    case MessageContext.LAST_7_DAYS:
      return getLastSevenDayMessages({ client, token, channel })
    case MessageContext.LATEST_MESSAGES:
      return getLatestMessagesWithReplies({ client, token, channel })
  }
}

function getEmptyMessageFromContext(messageContext) {
  if (messageContext === MessageContext.UNREAD_MESSAGES) return "No unread Messages"
  else if (messageContext === MessageContext.LATEST_MESSAGES) return "No Latest Messages"
  else if (messageContext === MessageContext.LAST_7_DAYS) return "No Messages in the last 7 days"

  return undefined
}

module.exports = { getThreadReplies, getAllThreads, getMessagesFromContext, getEmptyMessageFromContext }

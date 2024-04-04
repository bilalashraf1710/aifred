const { Logger } = require("@slack/bolt")
const { WebClient } = require("@slack/web-api")
const { getRandomWaitingMessage } = require("../utils/message")
const { invokeAgainstTarget } = require("./langChain")

const SLACK_API_ERROR = "slack_webapi_platform_error"

/**
 * @typedef {object} ChatAIfredContext
 * @property {string} userToken
 * @property {string} botToken
 */

/**
 * @typedef {object} ChatAIfredMessageBody
 * @property {string} text
 * @property {string} channel
 * @property {string} threadTS
 * @property {Logger | undefined} logger
 * @property {WebClient} client
 */

/**
 * @type {ChatAIfredMessageBody}
 */
let ChatAIfredMessageBody

/**
 * @param {ChatAIfredMessageBody} param
 * @returns {Promise<void>}
 */
async function chatAIfred({ text, channel, threadTS, client }) {
  if (text.trim() === "") return

  const waitMessage = getRandomWaitingMessage()
  const thinkingMessage = await client.chat.postMessage({ channel, thread_ts: threadTS, text: waitMessage })

  // get thread history for context
  const replies = await client.conversations.replies({ channel, ts: threadTS })
  if (!replies.ok) {
    await client.chat.postMessage({ thread_ts: threadTS, channel, text: replies.error })
    return
  }
  const messages = replies.messages || []

  // remove the thinkingMessage
  messages.pop()
  const targetMessage = messages.pop() || ""

  const response = await invokeAgainstTarget(targetMessage, messages, "ChatWithAIFred")

  let reply = {}
  try {
    reply = JSON.parse(response)
  } catch (err) {
    reply = { text: response }
  }

  await client.chat.delete({ channel, ts: thinkingMessage.ts })
  await client.chat.postMessage({ thread_ts: threadTS, channel, ...reply })
}

/**
 * @typedef {object} DeleteChatAIfredMessageBody
 * @property {string} channel
 * @property {string} thread_ts
 * @property {string} ts
 * @property {Logger | undefined} logger
 * @property {ChatAIfredContext} context
 * @property {WebClient} client
 */

/**
 * @type {DeleteChatAIfredMessageBody}
 */
let DeleteChatAIfredMessageBody

/**
 *
 * @param {DeleteChatAIfredMessageBody} param
 * @returns {Promise<void>}
 */
async function deleteChatAIfred({ channel, thread_ts, ts, context, client }) {
  try {
    const replies = await client.conversations.replies({ channel, ts: thread_ts, oldest: ts })
    // the first message is the parent message.
    const messages = (replies.messages ?? []).slice(1)

    for (const message of messages) {
      const token = message.bot_id ? context.botToken : context.userToken
      await client.chat.delete({ channel, ts: message.ts, token })
    }
  } catch (err) {
    if (err.code === SLACK_API_ERROR && err.data?.error === "thread_not_found") {
      return
    }
    console.error(JSON.stringify(err))
  }
}

module.exports = { chatAIfred, deleteChatAIfred }

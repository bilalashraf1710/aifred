const { WebClient } = require("@slack/web-api")
const { getRandomWaitingMessage } = require("../utils/message")
const { invokeAgainstTarget } = require("./langChain")

/**
 * @typedef {object} ChatAIfredMessageBody
 * @property {string} text
 * @property {string} channel
 * @property {string} threadTS
 * @property {WebClient} client
 */

/**
 * @type {ChatAIfredMessageBody}
 */
let ChatAIfredMessageBody

/**
 *
 * @param {ChatAIfredMessageBody} messageBody
 * @returns {object | string}
 */
async function chatAIfred({ text, channel, threadTS, client }) {
  const waitMessage = getRandomWaitingMessage()
  const thinkingMessage = await client.chat.postMessage({ channel, thread_ts: threadTS, text: waitMessage })

  if (text.trim() === "") return

  // get thread history for context
  const replies = await client.conversations.replies({ channel, ts: threadTS })
  if (!replies.ok) {
    await client.chat.postMessage({ thread_ts: threadTS, channel, text: replies.error })
    return
  }
  const messages = replies.messages || []
  // pop the thinkingMessage
  messages.pop()
  const targetMessage = messages.pop() || ""

  const response = await invokeAgainstTarget(targetMessage, messages, "ChatWithAIFred")

  await client.chat.delete({ channel, ts: thinkingMessage.ts })
  try {
    return JSON.parse(response)
  } catch (err) {
    return response
  }
}

module.exports = { chatAIfred }

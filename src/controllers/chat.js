const { SlackEventMiddlewareArgs, AllMiddlewareArgs, StringIndexed } = require("@slack/bolt")
const { invokeAgainstTarget } = require("../services/langChain")
const { getRandomWaitingMessage } = require("../utils/message")

/**
 * @param {SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs<StringIndexed>} message
 */
async function chatWithAIfred({ event, client, say }) {
  const { text, channel, ts, thread_ts } = event
  const thread = thread_ts || ts

  const waitMessage = getRandomWaitingMessage()
  const thinkingMessage = await say({ channel, thread_ts: thread, text: waitMessage })

  if (text.trim() === "") return

  // get thread history for context
  const replies = await client.conversations.replies({ channel, ts: thread })
  if (!replies.ok) {
    await say({ thread_ts: thread, channel, text: replies.error })
    return
  }
  const messages = replies.messages || []
  // pop the thinkingMessage
  messages.pop()
  const targetMessage = messages.pop() || ""

  const response = await invokeAgainstTarget(targetMessage, messages)

  let block = undefined
  try {
    block = JSON.parse(response)
  } catch (err) {
    console.error("Couldn't parse the response", err)
  }

  await client.chat.delete({ channel, ts: thinkingMessage.ts })
  await say({ thread_ts: thread, channel, ...(block || { text: response }) })
}

module.exports = { chatWithAIfred }

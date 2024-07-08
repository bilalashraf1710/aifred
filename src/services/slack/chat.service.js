const { Logger } = require("@slack/bolt")
const { WebClient } = require("@slack/web-api")
const { getRandomWaitingMessage } = require("../../utils/message")
const { delay } = require("../../utils/utils")
const { invokeAgainstTarget } = require("../langChain")
const requireText = require("require-text")
const chatPrompt = requireText("../../assets/prompts/initial/chatPrompt.txt", require)

const SLACK_API_ERROR = "slack_webapi_platform_error"

/**
 * @typedef {object} Context
 * @property {string} userToken
 * @property {string} botToken
 * @property {string} teamId
 * @property {string | undefined} userId
 */

/**
 * @typedef {object} ChatAIfredMessageBody
 * @property {string} text
 * @property {string} channel
 * @property {string} threadTS
 * @property {Logger} logger
 * @property {Context} context
 * @property {WebClient} client
 */

/**
 * @param {ChatAIfredMessageBody} param
 * @returns {Promise<void>}
 */
async function chatAIfred({ text, channel, threadTS, logger, context, client }) {
  if (text.trim() === "") return

  try {
    const waitMessage = getRandomWaitingMessage()
    const thinkingMessage = await client.chat.postMessage({ channel, thread_ts: threadTS, text: waitMessage })

    // get thread history for context
    logger.info(
      `chatAIfred - Getting messages in thread ${threadTS} in channel ${channel} for team ${context.teamId} and user ${context.userId} for context`
    )
    const replies = await client.conversations.replies({ channel, ts: threadTS })
    if (!replies.ok) {
      logger.error(
        `❌ chatAIfred - No messages found in thread ${threadTS} in channel ${channel} for team ${context.teamId} and user ${context.userId}`,
        replies.error
      )
      await client.chat.postMessage({ thread_ts: threadTS, channel, text: replies.error })
      return
    }

    const messages = replies.messages || []

    // remove the thinkingMessage
    messages.pop()
    const targetMessage = messages.pop() || {}

    const response = await invokeAgainstTarget(chatPrompt, { context: messages, input: targetMessage.text })

    //     response = await replaceIdsWithNames(response, client)

    let reply = {}
    try {
      reply = JSON.parse(response)
    } catch (err) {
      reply = { text: response }
    }

    logger.info(
      `chatAIfred - Sending generated response in thread ${threadTS} in channel ${channel} for team ${context.teamId} and user ${context.userId}`
    )
    await client.chat.delete({ channel, ts: thinkingMessage.ts })
    await client.chat.postMessage({ thread_ts: threadTS, channel, ...reply })
  } catch (err) {
    logger.error(`❌ chatAIfred - Error`, err)
  }
}

/**
 * @typedef {object} DeleteChatAIfredMessageBody
 * @property {string} channel
 * @property {string} thread_ts
 * @property {string} ts
 * @property {Logger} logger
 * @property {Context} context
 * @property {WebClient} client
 */

/**
 *
 * @param {DeleteChatAIfredMessageBody} param
 * @returns {Promise<void>}
 */
async function deleteChatAIfred({ channel, thread_ts, ts, context, logger, client }) {
  try {
    const replies = await client.conversations.replies({ channel, ts: thread_ts, oldest: ts })

    // the first message is the parent message.
    const messages = (replies.messages ?? []).slice(1)

    logger.info(
      `deleteChatAIfred - Deleting ${messages.length} chat messages in thread ${thread_ts} in channel ${channel} for team ${context.teamId}`
    )
    for (const message of messages) {
      console.log("context is : ", context)
      try {
        if (!message.bot_id) {
          logger.info(`deleteChatAIfred - updating message metadata for user message ${message.ts}`)
          const metadata = { event_type: "message_deleted", event_payload: { deletedBy: "aifred" } }
          console.log("this is the payload: ", { channel, ...message, metadata, token: context.userToken })
          await client.chat.update({ channel, ...message, metadata, token: context.userToken })
        }

        // const dmList = await client.conversations.list({
        //   token: context.botToken,
        //   limit: 500,
        //   exclude_archived: true,
        //   types: "im,mpim",
        // })

        // console.log("dmList", dmList)
        // let dmChannel = dmList.channels.find(({ user }) => user === context.botUserId)
        // console.log("dmChannel", dmChannel)
        const token = message.bot_id ? context.botToken : context.userToken
        await client.chat.delete({ channel, ts: message.ts, token })
        await delay(1000)
      } catch (err) {
        logger.warn(`deleteChatAIfred - Error in deleting chat message ${message.ts} in thread ${message.thread_ts}`, err)
      }
    }
  } catch (err) {
    if (err.code === SLACK_API_ERROR && err.data?.error === "thread_not_found") return

    logger.error(
      `❌ deleteChatAIfred - Error in deleting chat message(s) in thread ${thread_ts} in channel ${channel} for team ${context.teamId}`,
      err
    )
  }
}

module.exports = { chatAIfred, deleteChatAIfred }

const { Context, Logger } = require("@slack/bolt")
const { WebClient } = require("@slack/web-api")

const { MessageElement: ConvHistoryMessage } = require("@slack/web-api/dist/response/ConversationsHistoryResponse")
const { MessageElement: ConvRepliesMessage } = require("@slack/web-api/dist/response/ConversationsRepliesResponse")
const { SlackTimestamp } = require("../../utils/slack")
const { BuiltInPrompts, AskAIfredBuiltInPrompt } = require("../../utils/prompts/builtinPrompts")
const { invokeAgainstTarget } = require("../langChain")

/**
 * @typedef {object} AskAIfredMessageBody
 * @property {Context} context
 * @property {WebClient} client
 * @property {Logger} logger
 * @property {string} channel Conversation id
 * @property {SlackTimestamp} targetTS target Slack message `ts` value
 * - if the target message is not known, provide timestamp of the action instead to ensure
 * correct target message is chosen in case someone posts in the meantime
 * @property {SlackTimestamp | undefined} threadTS Unique identifier of the thread if in thread context
 * @property {string | undefined} prompt exactly one of `prompt`/`builtInPrompt` is required
 * @property {AskAIfredBuiltInPrompt | undefined} builtInPrompt exactly one of `prompt`/`builtInPrompt` is required
 */

/**
 * @type {AskAIfredMessageBody}
 */
let AskAIfredMessageBody

/**
 * @description Handles queries done via "Ask AIfred" shortcut/command.
 * - If in thread context: fetches N replies before the target threaded message for context, then runs the prompt against target message.
 * - If not in thread context: fetches N messages before the target message for context, then runs the prompt against target message.
 * @param {AskAIfredMessageBody} messageBody
 */
async function AskAIfred({ context, client, logger, channel, threadTS, targetTS, prompt, builtInPrompt }) {
  let aiFredResponse = ""
  let lastMessage = ""

  const promptLimit = Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_CUSTOM || "6")
  const selectedPrompt = prompt ? { prompt, limit: promptLimit } : BuiltInPrompts[builtInPrompt]

  try {
    logger.info(
      `Ask AIfred - fetching ${threadTS ? `replies in thread ${threadTS}` : "conversations"} from channel ${channel} before timestamp ${targetTS}`
    )
    let response = {}
    if (threadTS) {
      response = await client.conversations.replies({
        channel,
        latest: targetTS,
        limit: selectedPrompt.limit,
        inclusive: true,
        ts: threadTS,
      })
    } else if (targetTS) {
      response = await client.conversations.history({
        channel,
        latest: targetTS,
        limit: selectedPrompt.limit,
        inclusive: true,
      })
    }

    /**
     * @type {(ConvHistoryMessage & ConvRepliesMessage)[]}
     */
    const messageHistory = response.ok ? response.messages : []

    if (messageHistory.length > 0 || !targetTS) {
      lastMessage = messageHistory[0]?.text ?? ""
      //       aiFredResponse = await invokeAgainstTarget(messageHistory selectedPrompt.prompt)
      aiFredResponse = ""
      logger.info(`Ask AIfred - successfully processed prompt: "${selectedPrompt.prompt}" and got response: ${aiFredResponse}`)
    } else {
      logger.error(
        `Ask AIfred - Couldn't fetch replies in channel ${channel}${threadTS ? ` within thread ${threadTS}` : ""}
        before timestamp ${targetTS} for team ${context.teamId} and user ${context.userId} - Error: ${response.error}`
      )
      aiFredResponse = `No messages found${threadTS ? " in this thread" : ""}!`
    }
  } catch (err) {
    logger.error(`Ask AIfred - Unexpected error ${err}`)
    aiFredResponse = "Oops! There was an unexpected error in processing your request. Please try again later!"
  }

  return { response: aiFredResponse, lastMessage }
}

module.exports = { AskAIfred, AskAIfredBuiltInPrompt, AskAIfredMessageBody }

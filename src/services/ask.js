const { Context, Logger } = require("@slack/bolt")
const { WebClient } = require("@slack/web-api")

const { MessageElement: ConvHistoryMessage } = require("@slack/web-api/dist/response/ConversationsHistoryResponse")
const { MessageElement: ConvRepliesMessage } = require("@slack/web-api/dist/response/ConversationsRepliesResponse")
const { SlackTimestamp } = require("../utils/slack")
const { getAIfredAskAnswer } = require("../utils/blocks/aifredAskBlocks")
const { BuiltInPrompts, AskAIfredBuiltInPrompt } = require("../utils/langchain/builtinPrompts")
const { invokeAgainstTarget } = require("./langChain")

/**
 * @typedef {object} AskAIfredMessageBody
 * @property {Context} context
 * @property {WebClient} client
 * @property {Logger | undefined} logger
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
  try {
    const promptLimit = Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_CUSTOM || "6")
    const selectedPrompt = prompt ? { prompt, limit: promptLimit } : BuiltInPrompts[builtInPrompt]

    let response
    if (threadTS) {
      response = await client.conversations.replies({
        channel,
        latest: targetTS,
        limit: selectedPrompt.limit,
        inclusive: true,
        ts: threadTS,
      })
    } else {
      response = await client.conversations.history({
        channel,
        latest: targetTS,
        limit: selectedPrompt.limit,
        inclusive: true,
      })
    }

    if (!response.ok) {
      logger.error(
        `Ask AIfred - Couldn't fetch replies in channel ${channel}${threadTS ? ` within thread ${threadTS}` : ""}
          before timestamp ${targetTS} for team ${context.teamId} and user ${context.userId}
          ${response.error}`
      )
      aiFredResponse = `No messages found${threadTS ? " in this thread" : ""}!`
    }

    /**
     * @type {(ConvHistoryMessage & ConvRepliesMessage)[]}
     */
    const messageHistory = response.ok ? response.messages : []

    if (messageHistory.length > 0) {
      const targetMessage = messageHistory.pop()
      aiFredResponse = await invokeAgainstTarget(targetMessage, messageHistory, "AskAIFred", selectedPrompt.prompt)
      logger.info(
        `Ask AIfred - successfully processed prompt: "${selectedPrompt.prompt}" and got response:
        ${aiFredResponse}`
      )
    } else {
      logger.warn(
        `Ask AIfred - No messages found in channel ${channel}${threadTS ? ` within thread ${threadTS}` : ""}
        before timestamp ${targetTS} for team ${context.teamId} and user ${context.userId}`
      )
      aiFredResponse = `No messages found${threadTS ? " in this thread" : ""}!`
    }
  } catch (err) {
    logger.error(`Ask AIfred - Unexpected error ${err}`)
    aiFredResponse = "Oops! There was an unexpected error in processing your request. Please try again later!"
  }
  // TODO: show Yes/No/Close buttons and handle them - UI logic should be in a separate module, it'd be better to have a handler function in there
  // to handle Ask AIfred response instead of implementing it here.
  await client.chat.postEphemeral({
    channel,
    user: context.userId,
    thread_ts: threadTS,
    blocks: getAIfredAskAnswer(aiFredResponse).blocks,
  })
}

module.exports = { AskAIfred, AskAIfredBuiltInPrompt, AskAIfredMessageBody }

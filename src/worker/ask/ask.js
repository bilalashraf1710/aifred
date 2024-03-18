const { Context, Logger } = require("@slack/bolt")
const { WebClient } = require("@slack/web-api")
const { MessageElement: ConvHistoryMessage } = require("@slack/web-api/dist/response/ConversationsHistoryResponse")
const { MessageElement: ConvRepliesMessage } = require("@slack/web-api/dist/response/ConversationsRepliesResponse")
const { SlackTimestamp } = require("../../utils/slack")
const { invokeAgainstTarget } = require("../../langChain/langChain")

/**
 * @description "Enum" containing supported Built-in prompts for Ask AIfred command.
 */
const BuiltInPrompts = Object.freeze({
  /**
   * Short summary
   */
  TLDR: {
    prompt: "Summarize the conversation in one sentence",
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_TLDR || "6"),
  },
  /**
   * Detailed explanation
   */
  Elaborate: {
    prompt: "Explain in more detail what this message is about",
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_ELABORATE || "6"),
  },
  /**
   * Simplify concept
   */
  ExplainToGrandma: {
    prompt: "Explain this to me like I'm your grandma",
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_EXPLAIN_TO_GRANDMA || "1"),
  },
  /**
   * Convert to Italian language
   */
  TranslateIT: {
    prompt: "Translate to Italian",
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_TRANSLATE_IT || "1"),
  },
  /**
   * Brief overview
   */
  Summarize: {
    prompt: "Summarize the message in the context of the whole conversation",
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_SUMMARIZE || "6"),
  },
  /**
   * Define tasks and assignees
   */
  ActionItem: {
    prompt: "Create action item list with tasks and assignees",
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_ACTION_ITEM || "6"),
  },
})

/**
 * @typedef {keyof BuiltInPrompts} AskAIfredBuiltInPrompt
 */

/**
 * @type {AskAIfredBuiltInPrompt}
 */
let AskAIfredBuiltInPrompt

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
 * - If in thread context: fetches whole thread history up to the target message for context, then runs the prompt against target message.
 * - If not in thread context: fetches N messages before the target message for context, then runs the prompt against target message.
 * @param {AskAIfredMessageBody} messageBody
 */
const AskAIfred = async ({ context, client, logger, channel, threadTS, targetTS, prompt, builtInPrompt }) => {
  let aifredResponse = ""
  try {
    const selectedPrompt = prompt
      ? { prompt, limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_CUSTOM || "1") }
      : BuiltInPrompts[builtInPrompt]

    /**
     * @type {(ConvHistoryMessage & ConvRepliesMessage)[]}
     */
    let messageHistory
    if (threadTS) {
      const response = await client.conversations.replies({
        channel,
        ts: threadTS,
        oldest: threadTS,
        latest: targetTS,
        limit: selectedPrompt.limit,
        inclusive: true,
      })
      if (response.ok) {
        messageHistory = response.messages
      } else {
        logger.error(
          ```Ask AIfred - Couldn't fetch replies in channel ${channel} within thread ${threadTS} before timestamp ${targetTS} for team ${context.teamId} and user ${context.userId}
        ${response.error}```
        )
        aifredResponse = "No messages found in this thread!"
      }
    } else {
      const response = await client.conversations.history({
        channel,
        latest: targetTS,
        limit: selectedPrompt.limit,
        inclusive: true,
      })
      if (response.ok) {
        messageHistory = response.messages
      } else {
        logger.error(
          ```Ask AIfred - Couldn't fetch history in channel ${channel} before timestamp ${targetTS} for team ${context.teamId} and user ${context.userId}
        ${response.error}```
        )
        aifredResponse = "No messages found!"
      }
    }

    if (messageHistory.length > 0) {
      const targetMessage = messageHistory.pop()
      aifredResponse = await invokeAgainstTarget(selectedPrompt.prompt, targetMessage, messageHistory)
      logger.info(
        ```Ask AIfred - successfully processed prompt: "${selectedPrompt.prompt}" and got response:
    ${aifredResponse}```
      )
    } else {
      logger.warn(
        `Ask AIfred - No messages found in channel ${channel} before timestamp ${targetTS} for team ${context.teamId} and user ${context.userId}`
      )
      aifredResponse = `No messages found${threadTS ? " in this thread" : ""}!`
    }
  } catch (err) {
    logger.error(`Ask AIfred - Unexpected error ${err}`)
    aifredResponse = "Oops! There was an unexpected error in processing your request. Please try again later!"
  }
  await client.chat.postEphemeral({
    channel,
    user: context.userId,
    text: "No messages found!",
    thread_ts: threadTS,
  })
}

module.exports = { AskAIfred, AskAIfredBuiltInPrompt, AskAIfredMessageBody }

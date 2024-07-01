const { Document } = require("langchain/document")
const { BaseDocumentLoader } = require("langchain/document_loaders/base")
const { MessageElement: ConvHistoryMessage } = require("@slack/web-api/dist/response/ConversationsHistoryResponse")
const { MessageElement: ConvRepliesMessage } = require("@slack/web-api/dist/response/ConversationsRepliesResponse")
const { fromUnixTime, format } = require("date-fns")
const requireText = require("require-text")
const summaryTLDRPrompt = requireText("../../assets/prompts/ask/summary/summaryTLDR.txt", require)
const summaryBulletsPrompt = requireText("../../assets/prompts/ask/summary/summaryBullets.txt", require)
const summaryStoryPrompt = requireText("../../assets/prompts/ask/summary/summaryStory.txt", require)

const SUMMARY_PROMPTS = [summaryTLDRPrompt, summaryBulletsPrompt, summaryStoryPrompt]

/**
 * @description A class that extends the `BaseDocumentLoader` class. It represents a
 * document loader that loads documents from a Slack message history.
 * The `load()` method is implemented to transform a `ConvHistoryMessage` or `ConvRepliesMessage`
 * into a `Document` instance for each message. The metadata includes:
 * the channel id, unique timestamp of the message and its thread, team id, user id who posted the message
 * and their bot id (if message was posted by bot user).
 * @example
 * ```javascript
 * const loader = new SlackMessageDocumentLoader([
 *  { user: "U0000002", type: "message", text: "Hello!", ts: "1709729337.225719" },
 *  { user: "U0000001", type: "message", text: "Hi!", ts: "1709729337.225719" }
 * ]);
 * const docs = await loader.load();
 * ```
 */
class SlackMessageDocumentLoader extends BaseDocumentLoader {
  /**
   * @description Prepares a loader for Slack message history
   * @param {(ConvHistoryMessage & ConvRepliesMessage)[]} messageHistory
   * @param {string} prompt
   */
  constructor(prompt, messageHistory) {
    super()
    this.messageHistory = messageHistory
    this.prompt = prompt
  }

  /**
   * Loads the documents.
   * @returns {Promise<Document[]>}
   */
  async load() {
    return (this.messageHistory || [])
      .filter((message) => message.type === "message")
      .sort((message1, message2) => message1.ts.localeCompare(message2.ts))
      .map((message) => {
        // TODO: get display name for users (is this needed for LLM?) - this requires `users.list` scope to call the web api
        // and cross-reference by known ids.
        // I'm not sure this would be in line with GDPR if we sent those to e.g. OpenAI, might need to just use user ids
        // and then replace their occurences in the response if needed.
        // Note that for Enterprise Grid, there will be user ids that cannot be identified by `users.list` - might need to
        // consider using `user.info` instead to fetch info for every user separately.
        // const username = message.bot_id ? "assistant" : "user"

        const date = format(fromUnixTime(message.ts), "dd MMMM, yyyy")
        return new Document({
          pageContent: SUMMARY_PROMPTS.includes(this.prompt) ? `message: ${message.text} \n date: ${date}` : message.text,
          metadata: {
            bot_id: message.bot_id,
            channel: message.channel,
            team: message.team,
            thread_ts: message.thread_ts,
            ts: message.ts,
            user: message.user,
          },
        })
      })
  }
}

module.exports = { SlackMessageDocumentLoader }

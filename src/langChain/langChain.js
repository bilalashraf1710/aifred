const { SlackMessageDocumentLoader } = require("./slack")
const { TargetRephraser } = require("./targetRephraser")
const { getModel } = require("./models")

const { MessageElement: ConvHistoryMessage } = require("@slack/web-api/dist/response/ConversationsHistoryResponse")
const { MessageElement: ConvRepliesMessage } = require("@slack/web-api/dist/response/ConversationsRepliesResponse")

/**
 *
 * @param {string} userPrompt
 * @param {ConvHistoryMessage & ConvRepliesMessage} targetMessage
 * @param {(ConvHistoryMessage & ConvRepliesMessage)[]} additionalContext
 * @returns {Promise<string>}
 */
const invokeAgainstTarget = async (userPrompt, targetMessage, additionalContext) => {
  let context = []
  if (additionalContext.length > 0) {
    // We have some additional context, so process it in a way that LangChain understands
    const loader = new SlackMessageDocumentLoader(additionalContext)
    context = await loader.loadAndSplit()
  }

  const rephraser = new TargetRephraser(getModel(process.env.TARGET_REPHRASER_MODEL || "gpt-3.5-turbo"))
  return await rephraser.rephraseTarget(userPrompt, targetMessage.text, context)
}

module.exports = { invokeAgainstTarget }

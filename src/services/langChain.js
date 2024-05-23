const { LLM } = require("./llm.service")
const { getModel, AIConfig } = require("../utils/langchain/models")
const { SlackMessageDocumentLoader } = require("../utils/langchain/slackDocumentLoader")
const { MessageType } = require("../utils/message")

const { MessageElement: ConvHistoryMessage } = require("@slack/web-api/dist/response/ConversationsHistoryResponse")
const { MessageElement: ConvRepliesMessage } = require("@slack/web-api/dist/response/ConversationsRepliesResponse")

/**
 *
 * @param {ConvHistoryMessage & ConvRepliesMessage} targetMessage
 * @param {(ConvHistoryMessage & ConvRepliesMessage)[]} additionalContext
 * @param {MessageType | undefined} messageType
 * @param {string | undefined} userPrompt
 * @param {AIConfig} config
 * @returns {Promise<string>}
 */
const invokeAgainstTarget = async (targetMessage, additionalContext, messageType, userPrompt, config) => {
  let context = []
  if (additionalContext.length > 0) {
    // We have some additional context, so process it in a way that LangChain understands
    const loader = new SlackMessageDocumentLoader(additionalContext, messageType)
    context = await loader.loadAndSplit()
  }

  const llm = new LLM(getModel(process.env.LLM_MODEL || "gpt-3.5-turbo", config), messageType)
  return await llm.process(targetMessage.text, context, userPrompt)
}

module.exports = { invokeAgainstTarget }

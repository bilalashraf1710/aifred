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
const invokeAgainstTarget = async (prompt, params, config) => {
  if (params?.context?.length > 0) {
    // We have some additional context, so process it in a way that LangChain understands
    const loader = new SlackMessageDocumentLoader(prompt, params?.context)
    params.context = await loader.loadAndSplit()
  }
  params.context = params?.context || []

  const llm = new LLM(getModel(process.env.LLM_MODEL || "gpt-4o", config))
  return await llm.process(prompt, params)
}

module.exports = { invokeAgainstTarget }

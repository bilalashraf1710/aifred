const { Document } = require("langchain/document")
const { createStuffDocumentsChain } = require("langchain/chains/combine_documents")
const { BaseLanguageModel } = require("@langchain/core/language_models/base")
const { ChatPromptTemplate } = require("@langchain/core/prompts")
const { RunnableSequence } = require("@langchain/core/runnables")
const { MessageType } = require("../utils/message")

const requireText = require("require-text")
// const { ConversationChain } = require("langchain/chains")

const askPrompt = requireText("../assets/prompts/initial/askPrompt.txt", require)
const rephrasePrompt = requireText("../assets/prompts/initial/rephrasePrompt.txt", require)
const chatPrompt = requireText("../assets/prompts/initial/chatPrompt.txt", require)
// const chatPrompt2 = `Answer the user's Question.\nQuestion: {input}\nHistory: {context}`
const translatePrompt = requireText("../assets/prompts/ask/translateITPrompt.txt", require)
const askInAskAnythingPrompt = requireText("../assets/prompts/ask/askPrompt.txt", require)
const customActionPrompt = requireText("../assets/prompts/ask/customActionPrompt.txt", require)
const summaryTLDRPrompt = requireText("../assets/prompts/ask/summary/summaryTLDR.txt", require)
const summaryBulletsPrompt = requireText("../assets/prompts/ask/summary/summaryBullets.txt", require)
const summaryStoryPrompt = requireText("../assets/prompts/ask/summary/summaryStory.txt", require)

/**
 * @description LLM agent that rephrases target text with given user instructions
 * and additional context.
 */
class LLM {
  /**
   * @param {BaseLanguageModel<string, any>} model
   * @param {MessageType} type
   */
  constructor(model, type = "AIfredAsk") {
    this.model = model
    this.type = type
  }

  /**
   * @param {string} template
   * @returns {Promise<RunnableSequence<Record<string, unknown>, Exclude<string, Error>>>}
   */
  async _getDocumentChain(template) {
    return (
      this.documentChain ||
      (this.documentChain = await createStuffDocumentsChain({
        llm: this.model,
        prompt: ChatPromptTemplate.fromTemplate(template),
      }))
    )
  }

  /**
   * Rephrases target text with given user instructions
   * and additional context.
   * @param {string} target target message to rephrase
   * @param {Document[]} context additional context
   * @param {string | undefined} input user instructions
   * @returns {Promise<string>} rephrased message
   */
  async process(target, context, input) {
    if (this.type === "Elaborate") {
      const chain = await this._getDocumentChain(input)
      const response = await chain.invoke({ context })
      return response.replace("[END]", "").trimEnd()
    }

    if (this.type === "AIfredChat") {
      const chain = await this._getDocumentChain(chatPrompt)
      return await chain.invoke({ input: target, context })
    }

    const chain = await this._getDocumentChain(this._getInitialTemplate())
    const response = await chain.invoke({ target, context, input })
    return response.replace("[END]", "").trimEnd()
  }

  _getInitialTemplate() {
    switch (this.type) {
      case "AIfredAsk":
        return askPrompt
      case "AIfredChat":
        return chatPrompt
      case "Translate":
        return translatePrompt
      case "AskInAskAnything":
        return askInAskAnythingPrompt
      case "CustomActions":
        return customActionPrompt
      case "SummaryPoints":
        return summaryBulletsPrompt
      case "SummaryStory":
        return summaryStoryPrompt
      case "SummaryTLDR":
        return summaryTLDRPrompt
      default:
        return rephrasePrompt
    }
  }
}

module.exports = { LLM }

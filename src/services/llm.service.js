const { Document } = require("langchain/document")
const { createStuffDocumentsChain } = require("langchain/chains/combine_documents")
const { BaseLanguageModel } = require("@langchain/core/language_models/base")
const { ChatPromptTemplate } = require("@langchain/core/prompts")
const { RunnableSequence } = require("@langchain/core/runnables")
const { MessageType } = require("../utils/message")

const requireText = require("require-text")
const askPrompt = requireText("../assets/prompts/initial/askPrompt.txt", require)
const rephrasePrompt = requireText("../assets/prompts/initial/rephrasePrompt.txt", require)
const chatPrompt = requireText("../assets/prompts/initial/chatPrompt.txt", require)
const translatePrompt = requireText("../assets/prompts/ask/translateITPrompt.txt", require)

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
   * @returns {Promise<RunnableSequence<Record<string, unknown>, Exclude<string, Error>>>}
   */
  async _getDocumentChain() {
    return (
      this.documentChain ||
      (this.documentChain = await createStuffDocumentsChain({
        llm: this.model,
        prompt: ChatPromptTemplate.fromTemplate(this._getInitialTemplate()),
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
    const chain = await this._getDocumentChain()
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
      default:
        return rephrasePrompt
    }
  }
}

module.exports = { LLM }

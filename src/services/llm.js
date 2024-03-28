const { Document } = require("langchain/document")
const { createStuffDocumentsChain } = require("langchain/chains/combine_documents")
const { BaseLanguageModel } = require("@langchain/core/language_models/base")
const { ChatPromptTemplate } = require("@langchain/core/prompts")
const { RunnableSequence } = require("@langchain/core/runnables")

const requireText = require("require-text")
const rephrasePrompt = requireText("../assets/prompts/initial/rephrasePrompt.txt", require)

/**
 * @description LLM agent that rephrases target text with given user instructions
 * and additional context.
 */
class LLM {
  /**
   * @param {BaseLanguageModel<string, any>} model
   */
  constructor(model) {
    this.model = model
  }

  /**
   * @returns {Promise<RunnableSequence<Record<string, unknown>, Exclude<string, Error>>>}
   */
  async _getDocumentChain() {
    return (
      this.documentChain ||
      (this.documentChain = await createStuffDocumentsChain({
        llm: this.model,
        prompt: ChatPromptTemplate.fromTemplate(rephrasePrompt),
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
}

module.exports = { LLM }

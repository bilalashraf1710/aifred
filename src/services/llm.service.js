const { Document } = require("langchain/document")
const { createStuffDocumentsChain } = require("langchain/chains/combine_documents")
const { BaseLanguageModel } = require("@langchain/core/language_models/base")
const { ChatPromptTemplate } = require("@langchain/core/prompts")
const { RunnableSequence } = require("@langchain/core/runnables")
const { MessageType } = require("../utils/message")

/**
 * @description LLM agent that rephrases target text with given user instructions
 * and additional context.
 */
class LLM {
  /**
   * @param {BaseLanguageModel<string, any>} model
   * @param {MessageType} type
   */
  constructor(model) {
    this.model = model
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
  async process(prompt, params) {
    const chain = await this._getDocumentChain(prompt)
    const response = await chain.invoke(params)
    return response.replace("[END]", "").trimEnd()
  }
}

module.exports = { LLM }

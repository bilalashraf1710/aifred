const { Document } = require("langchain/document")
const { createStuffDocumentsChain } = require("langchain/chains/combine_documents")
const { BaseLanguageModel } = require("@langchain/core/language_models/base")
const { ChatPromptTemplate } = require("@langchain/core/prompts")
const { RunnableSequence } = require("@langchain/core/runnables")

const requireText = require("require-text")
const targetRephraserPrompt = requireText("./targetRephraserPrompt.txt", require)

/**
 * @description LLM agent that rephrases target text with given user instructions
 * and additional context.
 */
class TargetRephraser {
  /**
   *
   * @param {BaseLanguageModel<string, any>} model
   */
  constructor(model) {
    this.model = model
  }

  /**
   * @returns {Promise<RunnableSequence<Record<string, unknown>, Exclude<string, Error>>>}
   */
  async _getTargetRephraserChain() {
    return (
      this.targetRephraserChain ||
      (this.targetRephraserChain = await createStuffDocumentsChain({
        llm: this.model,
        prompt: ChatPromptTemplate.fromTemplate(targetRephraserPrompt),
      }))
    )
  }

  /**
   * Rephrases target text with given user instructions
   * and additional context.
   * @param {string} input user instructions
   * @param {string} target target message to rephrase
   * @param {Document[]} context additional context
   * @returns {Promise<string>} rephrased message
   */
  async rephraseTarget(input, target, context) {
    const chain = await this._getTargetRephraserChain()
    const response = await chain.invoke({
      input,
      target,
      context,
    })
    return response.replace("[END]", "").trimEnd()
  }
}

module.exports = { TargetRephraser }

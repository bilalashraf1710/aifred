const { Context, Logger } = require("@slack/bolt")

/**
 * @description "Enum" containing supported Built-in prompts for Ask AIfred command.
 */
const BuiltInPrompts = Object.freeze({
  /**
   * Short summary
   */
  TLDR: "",
  /**
   * Detailed explanation
   */
  Elaborate: "",
  /**
   * Simplify concept
   */
  ExplainToGrandma: "",
  /**
   * Convert to Italian language
   */
  TranslateIT: "",
  /**
   * Brief overview
   */
  Summarize: "",
  /**
   * Define tasks and assignees
   */
  ActionItem: "",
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
 * @property {Logger | undefined} logger
 * @property {string | undefined} prompt exactly one of `prompt`/`builtInPrompt` is required
 * @property {AskAIfredBuiltInPrompt | undefined} builtInPrompt exactly one of `prompt`/`builtInPrompt` is required
 */

/**
 * @type {AskAIfredMessageBody}
 */
let AskAIfredMessageBody

/**
 * @description Handles queries done via "Ask AIfred" shortcut/command.
 * @param {AskAIfredMessageBody} messageBody
 */
const AskAIfred = async ({ context, logger, prompt, builtInPrompt }) => {
  console.log(context, logger, prompt, builtInPrompt)
}

module.exports = { AskAIfred, AskAIfredBuiltInPrompt, AskAIfredMessageBody }

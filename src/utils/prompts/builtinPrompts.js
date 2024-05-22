const requireText = require("require-text")
const translateITPrompt = requireText("../../assets/prompts/ask/translatePrompt.txt", require)

/**
 * @description "Enum" containing supported Built-in prompts for Ask AIfred command.
 */
const BuiltInPrompts = Object.freeze({
  /**
   * Translate
   */
  translate: {
    prompt: translateITPrompt,
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_TRANSLATE_IT || "1"),
  },
})

/**
 * @typedef {keyof BuiltInPrompts} AskAIfredBuiltInPrompt
 */

/**
 * @type {AskAIfredBuiltInPrompt}
 */
let AskAIfredBuiltInPrompt

module.exports = { BuiltInPrompts, AskAIfredBuiltInPrompt }

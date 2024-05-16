const requireText = require("require-text")
const tldrPrompt = requireText("../../assets/prompts/ask/tldrPrompt.txt", require)
const elaboratePrompt = requireText("../../assets/prompts/ask/elaboratePrompt.txt", require)
const explainToGrandmaPrompt = requireText("../../assets/prompts/ask/explainToGrandmaPrompt.txt", require)
const translateITPrompt = requireText("../../assets/prompts/ask/translateITPrompt.txt", require)
const summarizePrompt = requireText("../../assets/prompts/ask/summarizePrompt.txt", require)
const actionItemPrompt = requireText("../../assets/prompts/ask/actionItemPrompt.txt", require)

/**
 * @description "Enum" containing supported Built-in prompts for Ask AIfred command.
 */
const BuiltInPrompts = Object.freeze({
  /**
   * Short summary
   */
  tl_dr: {
    prompt: tldrPrompt,
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_TLDR || "6"),
  },
  /**
   * Detailed explanation
   */
  elaborate: {
    prompt: elaboratePrompt,
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_ELABORATE || "6"),
  },
  /**
   * Simplify concept
   */
  explain_simple: {
    prompt: explainToGrandmaPrompt,
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_EXPLAIN_TO_GRANDMA || "1"),
  },
  /**
   * Convert to Italian language
   */
  translate: {
    prompt: translateITPrompt,
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_TRANSLATE_IT || "1"),
  },
  /**
   * Brief overview
   */
  summarize: {
    prompt: summarizePrompt,
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_SUMMARIZE || "6"),
  },
  /**
   * Define tasks and assignees
   */
  action_item: {
    prompt: actionItemPrompt,
    limit: Number(process.env.ASK_AIFRED_MESSAGES_LIMIT_ACTION_ITEM || "6"),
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

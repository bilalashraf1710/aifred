const requireText = require("require-text")

const acronymAndJargonDecoderPrompt = requireText("../../assets/prompts/ask/elaborate/acronymAndJargonDecoder.txt", require)
const explainToAKidPrompt = requireText("../../assets/prompts/ask/elaborate/explainToAKid.txt", require)
const expandedExplanationPrompt = requireText("../../assets/prompts/ask/elaborate/expandedExplanation.txt", require)
const analogicalExplanationPrompt = requireText("../../assets/prompts/ask/elaborate/analogicalExplanation.txt", require)
const stepByStepBreakdownPrompt = requireText("../../assets/prompts/ask/elaborate/stepByStepBreakdown.txt", require)

/**
 * @description *Enum* containing Elaborate prompts with configs
 */
const ElaboratePrompts = Object.freeze({
  decoder: {
    prompt: acronymAndJargonDecoderPrompt,
    config: {
      temperature: 0.4,
    },
  },
  simplify: {
    prompt: explainToAKidPrompt,
    config: {
      temperature: 0.4,
    },
  },
  expand: {
    prompt: expandedExplanationPrompt,
    config: {
      temperature: 0.4,
    },
  },
  analogy: {
    prompt: analogicalExplanationPrompt,
    config: {
      temperature: 0.4,
    },
  },
  steps: {
    prompt: stepByStepBreakdownPrompt,
    config: {
      temperature: 0.4,
    },
  },
})

/**
 * @typedef {keyof ElaboratePrompts} ElaborateOptions
 */

/**
 * @type {ElaborateOptions}
 */
let ElaborateOptions

module.exports = { ElaborateOptions, ElaboratePrompts }

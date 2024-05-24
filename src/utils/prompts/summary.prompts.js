const requireText = require("require-text")
const summaryTLDRPrompt = requireText("../../assets/prompts/ask/summary/summaryTLDR.txt", require)
const summaryBulletsPrompt = requireText("../../assets/prompts/ask/summary/summaryBullets.txt", require)
const summaryStoryPrompt = requireText("../../assets/prompts/ask/summary/summaryStory.txt", require)

const SummaryPrompts = Object.freeze({
  tldr: {
    prompt: summaryTLDRPrompt,
    config: {
      temperature: 0.4,
    },
  },
  bullet_points: {
    prompt: summaryBulletsPrompt,
    config: {
      temperature: 0.4,
    },
  },
  full_narrative: {
    prompt: summaryStoryPrompt,
    config: {
      temperature: 0.4,
    },
  },
})

module.exports = { SummaryPrompts }

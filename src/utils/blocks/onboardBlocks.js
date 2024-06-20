const onboardingBlock = [
  { type: "header", text: { type: "plain_text", text: "Welcome to Alfred!", emoji: true } },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Meet Alfred :wave:, your AI-butler designed to enhance your Slack experience. Discover how Alfred can transform your workflow:",
    },
  },
  { type: "divider" },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: ":one: *Ask Alfred* \n_Ask Alfred to consider previous messages for context and provide answers. Ideal for follow-ups or detailed inquiries. Improve your understanding, secretly._",
    },
  },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: ":two: *Chat with Alfred* \n_Engage in a free chat with Alfred. Ask anything, and receive insights powered by AI. From trivia to advice, explore topics freely. A perfect way to brainstorm, learn, or simply satisfy your curiosity with AI's power._",
    },
  },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: ":three: *Rephrase with Alfred* \n_Alfred will help you communicate better with your team by rephrasing your messages into clear, actionable statements. Enhance clarity, promote action, and ensure your communication is on point. Make every message count with precision and understanding._",
    },
  },
  { type: "divider" },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Ready to get started? Use the commands, shortcuts or actions above to interact with Alfred and explore its capabilities. 🚀",
    },
  },
]

module.exports = { onboardingBlock }

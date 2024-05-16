const { Block } = require("@slack/bolt")

const getResultTitle = (flow) => {
  let text
  switch (flow) {
    case "translate":
      text = "Voilà, Your Answer!"
      break
    case "elaborate":
      text = "Voilà, My Explanation"
      break
    default:
      text = "Voilà, Your Answer!"
  }

  return { type: "plain_text", text }
}

const getElement = (elements) => ({
  type: "rich_text_input",
  action_id: "rich_text_input_action",
  initial_value: {
    type: "rich_text",
    elements,
  },
  dispatch_action_config: {
    trigger_actions_on: ["on_character_entered"],
  },
  focus_on_load: true,
})

const getResultDescription = (flow) => {
  let text
  switch (flow) {
    case "translate":
      text = "Here's your translation!\nIf you need adjustments or more translations, just let me know."
      break
    case "ask":
      text = "Here is the response for your question.\nIf there's anything more you need, just let me know!"
      break
    case "elaborate":
      text = "This is the elaborated text, I hope that it helps you understand better."
      break
    default:
      text = "Here's your answer"
  }

  return [{ type: "section", text: { type: "mrkdwn", text } }]
}

const getRichBlockHeader = (flow) => {
  switch (flow) {
    case "translate":
      return "Translated Text"
    case "elaborate":
      return "Elaborated Text"
    case "ask":
      return "Answer"
    default:
      return "Answer"
  }
}

const getRichTextBlock = ({ flow, elements }) => [
  {
    type: "input",
    block_id: "rich_text_block",
    label: { type: "plain_text", text: getRichBlockHeader(flow) },
    element: getElement(elements),
  },
]

/** @type {Block[]} */
const feedbackBlocks = [
  {
    type: "actions",
    block_id: "feedback_action",
    elements: [
      {
        type: "static_select",
        placeholder: { type: "plain_text", text: "Curious to know, how well did I do?" },
        options: [
          { text: { type: "plain_text", text: ":star-struck: Awesome" }, value: "awesome" },
          { text: { type: "plain_text", text: ":smile: Good" }, value: "good" },
          { text: { type: "plain_text", text: ":neutral_face: Okay" }, value: "okay" },
          { text: { type: "plain_text", text: ":slightly_frowning_face: Poor" }, value: "poor" },
          { text: { type: "plain_text", text: ":thumbsdown: Unhelpful" }, value: "unhelpful" },
        ],
        action_id: "aaa_feedback_action",
      },
    ],
  },
  { type: "context", elements: [{ type: "mrkdwn", text: "\n\n" }] },
]

/** @type {Block} */
const sendAsMeButtonBlock = {
  type: "context",
  elements: [
    {
      type: "mrkdwn",
      text: "If you click *Send As Me, Alfred*, I'll post the text in the Slack channel *#xyz* as a *Reply in thread* written by you. It won't appear as me, Alfred, your AI-butler.",
    },
  ],
}

/**
 * @param {string} text
 * @returns {Block}
 */
function mkdContextBlock(text) {
  return { type: "context", elements: [{ type: "mrkdwn", text }] }
}

module.exports = {
  feedbackBlocks,
  getResultDescription,
  getResultTitle,
  getRichBlockHeader,
  getElement,
  getRichTextBlock,
  sendAsMeButtonBlock,
  mkdContextBlock,
}

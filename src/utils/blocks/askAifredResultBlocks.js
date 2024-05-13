const getResultTitle = (flow) => {
  let text
  switch (flow) {
    case "translate":
      text = "Voilà, Your Answer!"
      break

    default:
      text = "Voilà, Your Answer!"
  }
  return {
    type: "plain_text",
    text,
  }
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
    default:
      text = "Here's your answer"
  }

  return [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text,
      },
    },
  ]
}

const getRichBlockHeader = (flow) => {
  switch (flow) {
    case "translate":
      return "Translated Text"
      break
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
    label: {
      type: "plain_text",
      text: getRichBlockHeader(flow),
    },
    element: getElement(elements),
  },
]

const feedbackBlocks = [
  {
    type: "actions",
    block_id: "feedback_action",
    elements: [
      {
        type: "static_select",
        placeholder: {
          type: "plain_text",
          text: "Curious to know, how well did I do?",
        },
        options: [
          {
            text: {
              type: "plain_text",
              text: ":star-struck: Awesome",
            },
            value: "awesome",
          },
          {
            text: {
              type: "plain_text",
              text: ":smile: Good",
            },
            value: "good",
          },
          {
            text: {
              type: "plain_text",
              text: ":neutral_face: Okay",
            },
            value: "okay",
          },
          {
            text: {
              type: "plain_text",
              text: ":slightly_frowning_face: Poor",
            },
            value: "poor",
          },
          {
            text: {
              type: "plain_text",
              text: ":thumbsdown: Unhelpful",
            },
            value: "unhelpful",
          },
        ],
        action_id: "ask_aifred_anything_feedback_action",
      },
    ],
  },
  {
    type: "context",
    elements: [
      {
        type: "mrkdwn",
        text: "\n\n",
      },
    ],
  },
]

const buttonDescription = [
  {
    type: "context",
    elements: [
      {
        type: "mrkdwn",
        text: "If you click *Send As Me, Alfred*, I'll post the text in the Slack channel *#xyz* as a *Reply in thread* written by you. It won't appear as me, Alfred, your AI-butler.",
      },
    ],
  },
]

function getAskAifredFeedbackText(selected_option) {
  switch (selected_option) {
    case "awesome":
      return "Wow, thanks so much! I’m thrilled to hear you found my assistance awesome! 😄"

    case "good":
      return "Thank you! I am glad to hear I was able to help well. Your feedback helps me keep improving!"

    case "okay":
      return "Thanks for letting me know! I am here to improve, so I appreciate your honesty."

    case "poor":
      return "I appreciate your feedback. I am sorry to hear I did not meet your expectations and will work on doing better."

    case "unhelpful":
      return "Thank you for your honesty. I will use your feedback to learn and improve. Let’s get it right next time!"
    default:
      return "Thanks for using me"
  }
}

const getFeedbackSubmittedBlock = (selected_option) => ({
  type: "context",
  elements: [
    {
      type: "mrkdwn",
      text: getAskAifredFeedbackText(selected_option),
    },
  ],
})

module.exports = {
  feedbackBlocks,
  getResultDescription,
  getResultTitle,
  getRichBlockHeader,
  getElement,
  getRichTextBlock,
  buttonDescription,
  getFeedbackSubmittedBlock,
}

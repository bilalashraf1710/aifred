const { Sentiments } = require("../enums/askAnything.enum")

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
            value: Sentiments.AWESOME,
          },
          {
            text: {
              type: "plain_text",
              text: ":smile: Good",
            },
            value: Sentiments.GOOD,
          },
          {
            text: {
              type: "plain_text",
              text: ":neutral_face: Okay",
            },
            value: Sentiments.OKAY,
          },
          {
            text: {
              type: "plain_text",
              text: ":slightly_frowning_face: Poor",
            },
            value: Sentiments.POOR,
          },
          {
            text: {
              type: "plain_text",
              text: ":thumbsdown: Unhelpful",
            },
            value: Sentiments.UNHELPFUL,
          },
          {
            text: {
              type: "plain_text",
              text: ":ladybug: Report a bug",
            },
            value: Sentiments.BUG,
          },
        ],
        action_id: "aaa_feedback_action",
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
    case Sentiments.AWESOME:
      return "Wow, thanks so much! I’m thrilled to hear you found my assistance awesome! 😄"

    case Sentiments.GOOD:
      return "Thank you! I am glad to hear I was able to help well. Your feedback helps me keep improving!"

    case Sentiments.OKAY:
      return "Thanks for letting me know! I am here to improve, so I appreciate your honesty."

    case Sentiments.POOR:
      return "I appreciate your feedback. I am sorry to hear I did not meet your expectations and will work on doing better."

    case Sentiments.UNHELPFUL:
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

const getUpdatedResultModal = ({ private_metadata, external_id, blocks }) => {
  return {
    type: "modal",
    private_metadata,
    callback_id: "aaa_result_modal",
    external_id,
    title: getResultTitle(private_metadata.selectedOption),
    submit: {
      type: "plain_text",
      text: "Send As Me, Alfred",
    },
    close: {
      type: "plain_text",
      text: "Close",
    },
    blocks,
  }
}

const getReportModal = (private_metadata) => ({
  type: "modal",
  private_metadata,
  callback_id: "aaa_report_modal",
  title: {
    type: "plain_text",
    text: "Help Me Fix an Issue",
    emoji: true,
  },
  submit: {
    type: "plain_text",
    text: "Send Bug, Alfred",
    emoji: true,
  },
  close: {
    type: "plain_text",
    text: "Cancel",
    emoji: true,
  },
  blocks: [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "Oh dear, it seems something didn’t go as planned, I'm sorry :pensive:.\nAs your AI-butler, I'm here to make things right.\nPlease describe the issue below, and I’ll ensure it's addressed promptly.",
      },
    },
    {
      type: "input",
      block_id: "expected_result",
      element: {
        type: "plain_text_input",
        multiline: true,
        action_id: "expected_result_input",
        placeholder: {
          type: "plain_text",
          text: "Tell me what went wrong and what you expected instead. I’ll review the details and work on a solution!",
        },
      },
      label: {
        type: "plain_text",
        text: "Describe the Issue",
        emoji: true,
      },
    },
    {
      type: "input",
      block_id: "should_share_temporarily",
      optional: true,

      element: {
        type: "checkboxes",

        options: [
          {
            text: {
              type: "mrkdwn",
              text: "Temporarily Share Your Request",
            },
            value: "share_request",
          },
        ],
        initial_options: [
          {
            text: {
              type: "mrkdwn",
              text: "Temporarily Share Your Request",
            },
            value: "share_request",
          },
        ],
        action_id: "share_request_checkbox",
      },
      label: {
        type: "plain_text",
        text: "Data Sharing Options",
        emoji: true,
      },
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: "Flagging this option allows me to safely share issue details with developers. Your data stays secure within our team and will be removed after 7 days.",
        },
      ],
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
  getUpdatedResultModal,
  getReportModal,
}

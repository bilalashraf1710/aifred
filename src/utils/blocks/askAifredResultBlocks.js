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

const getResultDescription = (flow) => {
  let description
  switch (flow) {
    case "translate":
      description = "Here's your translation!\nIf you need adjustments or more translations, just let me know."
      break
    default:
      description = "Here's your answer"
  }
  return description
}

const getRichBlockHeader = (flow) => {
  let header
  switch (flow) {
    case "translate":
      header = "Translated Text"
      break
    default:
      header = "Answer"
  }
  return header
}

const feedbackBlocks = [
  {
    type: "actions",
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

module.exports = { feedbackBlocks, getResultDescription, getResultTitle, getRichBlockHeader }

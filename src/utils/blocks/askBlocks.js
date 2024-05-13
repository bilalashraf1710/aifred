const getAskBlocks = ({ private_metadata }) => {
  return {
    type: "modal",
    private_metadata,
    callback_id: "ask_block",
    external_id: "ask_block",
    title: {
      type: "plain_text",
      text: "How Can I Help?",
      emoji: true,
    },
    submit: {
      type: "plain_text",
      text: "Alfred, Your Take?",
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
          text: "Simply type your message-related question into the text area below.\nI'll use my knowledge to provide you with the best possible answer.",
        },
      },
      {
        type: "input",
        block_id: "question_input",
        label: {
          type: "plain_text",
          text: "Your Question",
        },
        element: {
          type: "plain_text_input",
          multiline: true,
          action_id: "question_input_action",
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Do you want to chat 1:1 something not related to this channel, message or thread?",
        },
        accessory: {
          type: "button",
          text: {
            type: "plain_text",
            text: "Let's Chat!",
          },
          action_id: "chat_action_ask_ask_everything",
        },
      },
    ],
  }
}

module.exports = { getAskBlocks }

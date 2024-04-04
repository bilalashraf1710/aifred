const { ModalView } = require("@slack/bolt")

/**
 * @type {ModalView}
 */
const AIfredChatModal = {
  type: "modal",
  callback_id: "chat_with_aifred_modal",
  title: { type: "plain_text", text: "Chat with AIfred", emoji: true },
  submit: { type: "plain_text", text: "Start Chat", emoji: true },
  close: { type: "plain_text", text: "Cancel", emoji: true },
  blocks: [
    {
      type: "context",
      elements: [
        {
          type: "plain_text",
          text: "Engage in a free chat with AIfred. Ask anything, and receive insights powered by AI. From trivia to advice, explore topics freely. A perfect way to brainstorm, learn, or simply satisfy your curiosity with AI's power",
          emoji: true,
        },
      ],
    },
    {
      type: "input",
      block_id: "textarea_block",
      element: { type: "plain_text_input", multiline: true, action_id: "textarea" },
      label: { type: "plain_text", text: "Describe your request", emoji: true },
    },
  ],
}

module.exports = { AIfredChatModal }

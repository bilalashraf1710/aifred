const { ModalView, SectionBlock } = require("@slack/bolt")
const { feedbackBlocks, getRichTextBlock, getSendMessageDropdown } = require("./askAifredResultBlocks")

/**
 *
 * @param {string} private_metadata
 * @returns {ModalView}
 */
const getAskModal = (private_metadata, question) => {
  return {
    type: "modal",
    private_metadata,
    callback_id: "ask_block",
    external_id: "aaa_ask_flow",
    title: { type: "plain_text", text: "How Can I Help?", emoji: true },
    submit: { type: "plain_text", text: "Alfred, Your Take?", emoji: true },
    close: { type: "plain_text", text: "Cancel", emoji: true },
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
        label: { type: "plain_text", text: "Your Question" },
        element: { type: "plain_text_input", multiline: true, action_id: "question_input_action", initial_value: question },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Do you want to chat 1:1 something not related to this channel, message or thread?",
        },
        accessory: {
          type: "button",
          text: { type: "plain_text", text: "Let's Chat!" },
          action_id: "ask_chat_action",
        },
      },
      {
        type: "section",
        text: { type: "mrkdwn", text: "Do you need to change the context?" },
        accessory: {
          type: "button",
          text: { type: "plain_text", text: "Go Back" },
          action_id: "back_to_channel_select",
        },
      },
    ],
  }
}

/**
 * @type {SectionBlock}
 */
const askChatSection = {
  type: "section",
  text: { type: "mrkdwn", text: "Do you have another question? Just ask!" },
  accessory: {
    type: "button",
    text: { type: "plain_text", text: "Ask Question, Alfred" },
    action_id: "ask_again_action",
  },
}

const getBlocks = ({ flow, elements, type }) => [
  {
    type: "section",
    text: { type: "mrkdwn", text: "Here is the response for your question.\nIf there's anything more you need, just let me know!" },
  },
  ...getRichTextBlock({ flow, elements }),
  {
    type: "section",
    text: { type: "mrkdwn", text: "Do you want to adjust any options?" },
    accessory: {
      type: "button",
      text: { type: "plain_text", text: "Go Back" },
      action_id: "ask_again_action",
    },
  },
  ...feedbackBlocks,
  ...getSendMessageDropdown(type),
]

const getAskResultModal = (elements = [], private_metadata, flow) => {
  const { type } = JSON.parse(private_metadata)
  const blocks = getBlocks({ flow, elements, type })

  return {
    type: "modal",
    private_metadata,
    callback_id: "aaa_result_modal",
    external_id: "ask_result_modal",
    title: { type: "plain_text", text: "Voilà, Your Answer!" },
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

module.exports = { getAskModal, askChatSection, getAskResultModal }

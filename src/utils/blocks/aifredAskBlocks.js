const { ModalView } = require("@slack/bolt")

/**
 * @type {ModalView}
 */
const AIfredAskModal = {
  type: "modal",
  callback_id: "aifred_ask_modal",
  title: { type: "plain_text", text: "Ask AIfred", emoji: true },
  submit: { type: "plain_text", text: "Ask", emoji: true },
  close: { type: "plain_text", text: "Cancel", emoji: true },
  blocks: [
    {
      type: "context",
      elements: [
        {
          type: "plain_text",
          text: "Ask AIfred to consider previous messages for context and provide answers.\nIdeal for follow-ups or detailed inquiries. Improve your understanding, secretly.",
          emoji: true,
        },
      ],
    },
    {
      type: "input",
      block_id: "textarea_block",
      element: { type: "plain_text_input", multiline: true, action_id: "textarea" },
      label: { type: "plain_text", text: "Describe your request", emoji: true },
      optional: true,
    },
    {
      type: "input",
      block_id: "options_block",
      element: {
        type: "radio_buttons",
        options: [
          {
            text: { type: "mrkdwn", text: ":point_up: Use the prompt above" },
            value: "prompt",
          },
          {
            text: { type: "mrkdwn", text: ":nerd_face: *TL;DR;* - Short summary" },
            value: "tl_dr",
          },
          {
            text: { type: "mrkdwn", text: ":mag: *Elaborate* - Detailed explanation" },
            value: "elaborate",
          },
          {
            text: { type: "mrkdwn", text: ":older_woman: *Explain to grandma* - Simplify concept" },
            value: "explain_simple",
          },
          {
            text: { type: "mrkdwn", text: ":it: *Translate* - Convert to Italian language" },
            value: "translate",
          },
          {
            text: { type: "mrkdwn", text: ":clipboard: *Summarize* - Brief overview" },
            value: "summarize",
          },
          {
            text: { type: "mrkdwn", text: ":white_check_mark: *Action Item* - Define tasks and assignees" },
            value: "action_item",
          },
        ],
        action_id: "radio_buttons",
      },
      label: { type: "plain_text", text: "OR choose a pre-built option", emoji: true },
    },
  ],
}

/**
 * @param {string} message
 * @return {ModalView}
 */
function getAIfredAskAnswer(message) {
  return {
    blocks: [
      {
        type: "section",
        text: { type: "mrkdwn", text: "Here's your formatted message *with emphasis* and `code formatting`." },
      },
      { type: "section", text: { type: "mrkdwn", text: message } },
      { type: "divider" },
      {
        type: "context",
        elements: [{ type: "plain_text", text: "Was this useful?", emoji: true }],
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: { type: "plain_text", text: "Yes", emoji: true },
            style: "primary",
            value: "yes",
            action_id: "aifred_ask_postive",
          },
          {
            type: "button",
            text: { type: "plain_text", text: "No", emoji: true },
            style: "danger",
            value: "no",
            action_id: "aifred_ask_negative",
          },
          {
            type: "button",
            text: { type: "plain_text", text: "Close", emoji: true },
            value: "close",
            action_id: "aifred_ask_cancel",
          },
        ],
      },
    ],
  }
}

module.exports = { AIfredAskModal, getAIfredAskAnswer }

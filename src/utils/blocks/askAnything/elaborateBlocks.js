const { SectionBlock, ModalView } = require("@slack/bolt")

const options = [
  {
    text: {
      type: "mrkdwn",
      text: ":nerd_face: *Acronyms and Jargon Decoder* - Translate industry jargon and acronyms into clear, simple language.",
    },
    value: "decoder",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":bulb: *Analogical Explanation* - Use analogies to make complex ideas relatable and understandable.",
    },
    value: "analogy",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":baby: *Explain to a Kid* - Simplify complex topics into easy-to-understand explanations.",
    },
    value: "simplify",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":mag: *Expanded Explanation* - Turn brief notes into detailed descriptions with all necessary context.",
    },
    value: "expand",
  },

  {
    text: {
      type: "mrkdwn",
      text: ":footprints: *Step-by-Step Breakdown* - Break down messages into clear, consecutive steps for easy understanding.",
    },
    value: "steps",
  },
]

/**
 * @param {string} private_metadata
 * @type {ModalView}
 */
function getElaborateOptionsModal(private_metadata, defaultOption = "decoder") {
  return {
    type: "modal",
    callback_id: "elaborate_options_modal",
    external_id: "aaa_elaborate",
    private_metadata,
    title: { type: "plain_text", text: "Alfred...Whaaat?", emoji: true },
    submit: { type: "plain_text", text: "Explain, Alfred", emoji: true },
    close: { type: "plain_text", text: "Close", emoji: true },
    blocks: [
      {
        type: "section",
        block_id: "elaborate_options",
        text: {
          type: "mrkdwn",
          text: "Choose how you'd like me to clarify information.\nPick an option below to tailor explanations to your needs:",
        },
        accessory: {
          type: "radio_buttons",
          initial_option: options.find((opt) => opt.value === defaultOption),
          options,
          action_id: "elaborate_option_select",
        },
      },
      {
        type: "actions",
        block_id: "feedback_action",
        elements: [
          {
            type: "button",
            action_id: "back_to_channel_select",
            text: { type: "plain_text", text: "Go Back" },
          },
        ],
      },
    ],
  }
}

/** @type {SectionBlock[]} */
const elaborateMiddleSections = [
  {
    type: "section",
    text: { type: "mrkdwn", text: "Need more clarity or another explanation?" },
    accessory: {
      type: "button",
      text: { type: "plain_text", text: "Elaborate Again, Alfred" },
      action_id: "elaborate_again",
    },
  },
  {
    type: "section",
    text: { type: "mrkdwn", text: "Got a specific question? Just ask!" },
    accessory: {
      type: "button",
      text: { type: "plain_text", text: "Ask Question, Alfred" },
      action_id: "elaborate_ask_question",
    },
  },
]

module.exports = { getElaborateOptionsModal, elaborateMiddleSections }

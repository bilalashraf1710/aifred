const { SectionBlock, ModalView } = require("@slack/bolt")
const { feedbackBlocks, getRichTextBlock, getSendMessageDropdown } = require("./askAifredResultBlocks")
const { SelectedOption } = require("../../enums/askAnything.enum")
const { getExternalId } = require("../../askAifredAnything")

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
    external_id: getExternalId("aaa_elaborate"),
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
          action_id: "acknowledgeable_elaborate_option_select",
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

/** @type {SectionBlock[]} */
const elaborateMiddleSections = [
  {
    type: "section",
    text: { type: "mrkdwn", text: "Do you want to adjust any options?" },
    accessory: {
      type: "button",
      text: { type: "plain_text", text: "Go Back" },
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

const elaborateFlowSection = (flow) => (flow === SelectedOption.ELABORATE ? elaborateMiddleSections : [])

const getBlocks = ({ flow, elements, type }) => [
  { type: "section", text: { type: "mrkdwn", text: "This is the elaborated text, I hope that it helps you understand better." } },
  ...getRichTextBlock({ flow, elements }),
  ...elaborateFlowSection(flow),
  ...feedbackBlocks,
  ...getSendMessageDropdown(type),
]

const getElaborateResultModal = (elements = [], private_metadata, flow) => {
  const { type } = JSON.parse(private_metadata)

  const title = "Voilà, My Explanation"
  const blocks = getBlocks({ flow, elements, type })

  return {
    type: "modal",
    private_metadata,
    callback_id: "aaa_result_modal",
    external_id: getExternalId("aaa_elaborate"),
    title: { type: "plain_text", text: title },
    submit: {
      type: "plain_text",
      text: "Let's Do, Alfred",
    },
    close: {
      type: "plain_text",
      text: "Close",
    },
    blocks,
  }
}

module.exports = { getElaborateOptionsModal, elaborateMiddleSections, getElaborateResultModal }

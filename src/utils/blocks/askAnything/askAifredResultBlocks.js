const { Block, ActionsBlock, ContextBlock, ModalView, RichTextInput } = require("@slack/bolt")
const { SelectedOption, AskAnythingType } = require("../../enums/askAnything.enum")

/**
 * @param {SelectedOption} option
 * @returns {string}
 */
const getResultTitle = (option) => {
  switch (option) {
    case "elaborate":
      return "Voilà, My Explanation"
    case "reply":
      return "Voilà, My Suggestion"
    case "translate":
      return "Voilà, My Translation"
    case "summarize":
      return "Voilà, Your Summary"
    default:
      return "Voilà, Your Answer!"
  }
}

/**
 * @param {SelectedOption} option
 * @returns {string}
 */
const getResultDescription = (option) => {
  switch (option) {
    case "translate":
      return "Here's your translation!\nIf you need adjustments or more translations, just let me know."
    case "ask":
      return "Here is the response for your question.\nIf there's anything more you need, just let me know!"
    case "elaborate":
      return "This is the elaborated text, I hope that it helps you understand better."
    case "summarize":
      return "I've condensed the information to give you a clear overview."
    default:
      return "Here's your answer"
  }
}

/**
 * @param {SelectedOption} option
 * @returns {string}
 */
const getRichBlockHeader = (option) => {
  switch (option) {
    case "translate":
      return "Translated Text"
    case "elaborate":
      return "Elaborated Text"
    case "ask":
      return "Answer"
    case "summarize":
      return "Summarized Text"
    case "reply":
      return "Refined Text"
    default:
      return "Answer"
  }
}

/**
 *
 * @param {} elements
 * @returns {RichTextInput}
 */
const getElement = (elements = []) => ({
  type: "rich_text_input",
  action_id: "rich_text_input_action",
  initial_value: { type: "rich_text", elements },
  dispatch_action_config: {
    trigger_actions_on: ["on_character_entered"],
  },
  focus_on_load: true,
})

const getRichTextBlock = ({ flow, elements }) => [
  {
    type: "input",
    block_id: "rich_text_block",
    label: { type: "plain_text", text: getRichBlockHeader(flow) },
    element: getElement(elements),
  },
]

/** @type {[ActionsBlock, ContextBlock]} */
const feedbackBlocks = [
  {
    type: "section",
    block_id: "aaa_feedback",
    text: {
      type: "mrkdwn",
      text: "Curious to know, how well did I do?",
      verbatim: false,
    },
    accessory: {
      type: "static_select",
      placeholder: {
        type: "plain_text",
        text: "Select a rating",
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
        {
          text: {
            type: "plain_text",
            text: ":ladybug: Report a bug",
          },
          value: "bug",
        },
      ],
      action_id: "aaa_result_feedback_action",
    },
  },
]

/**
 * @param {string} text
 * @returns {Block}
 */
function mkdContextBlock(text) {
  return { type: "context", elements: [{ type: "mrkdwn", text }] }
}

// const getUpdatedResultModal = ({ private_metadata, option, external_id, blocks }) => {
//   const title = getResultTitle(option)
//   return {
//     type: "modal",
//     private_metadata,
//     callback_id: "aaa_result_modal",
//     external_id,
//     title: { type: "plain_text", text: title },
//     submit: { type: "plain_text", text: "Let's Do, Alfred" },
//     close: { type: "plain_text", text: "Close" },
//     blocks,
//   }
// }

/**
 *
 * @param {string} private_metadata
 * @returns {ModalView}
 */
const getReportModal = (private_metadata) => ({
  type: "modal",
  private_metadata,
  callback_id: "aaa_bug_report_modal",
  title: { type: "plain_text", text: "Help Me Fix an Issue", emoji: true },
  submit: { type: "plain_text", text: "Send Bug, Alfred", emoji: true },
  close: { type: "plain_text", text: "Cancel", emoji: true },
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
      label: { type: "plain_text", text: "Describe the Issue", emoji: true },
    },
    {
      type: "input",
      block_id: "should_share_temporarily",
      optional: true,
      element: {
        type: "checkboxes",
        options: [{ text: { type: "mrkdwn", text: "Temporarily Share Your Request" }, value: "share_request" }],
        initial_options: [{ text: { type: "mrkdwn", text: "Temporarily Share Your Request" }, value: "share_request" }],
        action_id: "share_request_checkbox",
      },
      label: { type: "plain_text", text: "Data Sharing Options", emoji: true },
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

const getSendMessageDropdown = (type) => [
  {
    type: "input",
    block_id: "send_message_select",
    optional: true,
    element: {
      type: "static_select",
      placeholder: {
        type: "plain_text",
        text: "Select an option or leave blank",
      },
      options: [
        {
          text: {
            type: "plain_text",
            text: ":white_check_mark: That's it, thanks for your help!",
          },
          value: "close_modal",
        },
        {
          text: {
            type: "plain_text",
            text: ":speech_balloon: Reply on my behalf with a new message",
          },
          value: "send_new_message",
        },

        ...(type === AskAnythingType.MESSAGE
          ? [
              {
                text: {
                  type: "plain_text",
                  text: ":speech_balloon: Reply on my behalf with a threaded response",
                },
                value: "send_threaded_response",
              },
            ]
          : []),

        {
          text: {
            type: "plain_text",
            text: ":bell: Reminder: DM me",
          },
          value: "reminder_dm",
        },
        {
          text: {
            type: "plain_text",
            text: ":eyes: Reminder: Send as ‘only visible to you’",
          },
          value: "reminder_private",
        },
      ],
      action_id: "send_message_select_action",
    },
    label: {
      type: "plain_text",
      text: "What should I do next with this message?",
    },
  },
]

module.exports = {
  feedbackBlocks,
  getResultDescription,
  getResultTitle,
  getElement,
  getRichTextBlock,
  mkdContextBlock,
  //   getUpdatedResultModal,
  getReportModal,
  getSendMessageDropdown,
}

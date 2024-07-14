const { ModalView } = require("@slack/bolt")
const { feedbackBlocks, getSendMessageDropdown } = require("./askAifredResultBlocks")
const { getExternalId } = require("../../askAifredAnything")

const scopeOptions = [
  {
    text: {
      type: "plain_text",
      text: ":dart: Enhance clarity",
    },
    value: "enhance_clarity",
  },
  {
    text: {
      type: "plain_text",
      text: ":abc: Spelling & Grammar",
    },
    value: "spelling_grammar",
  },
  {
    text: {
      type: "plain_text",
      text: ":scissors: Make shorter",
    },
    value: "make_shorter",
  },
  {
    text: {
      type: "plain_text",
      text: ":page_with_curl: Make longer",
    },
    value: "make_longer",
  },
  {
    text: {
      type: "plain_text",
      text: ":baby: Simplify for understanding",
    },
    value: "simplify",
  },
  {
    text: {
      type: "plain_text",
      text: ":wrench: Technical specificity",
    },
    value: "technical",
  },
  {
    text: {
      type: "plain_text",
      text: ":speech_balloon: Add questions",
    },
    value: "add_questions",
  },
]

const toneOptions = [
  {
    text: {
      type: "plain_text",
      text: ":briefcase: Professional",
    },
    value: "professional",
  },
  {
    text: {
      type: "plain_text",
      text: ":hugging_face: Emphatic",
    },
    value: "emphatic",
  },
  {
    text: {
      type: "plain_text",
      text: ":simple_smile: Casual",
    },
    value: "casual",
  },
  {
    text: {
      type: "plain_text",
      text: ":white_circle: Neutral",
    },
    value: "neutral",
  },
  {
    text: {
      type: "plain_text",
      text: ":mortar_board: Educational",
    },
    value: "educational",
  },
  {
    text: {
      type: "plain_text",
      text: ":handshake: Persuasive",
    },
    value: "persuasive",
  },
  {
    text: {
      type: "plain_text",
      text: ":wave: Friendly",
    },
    value: "friendly",
  },
  {
    text: {
      type: "plain_text",
      text: ":rocket: Inspirational",
    },
    value: "inspirational",
  },
]

const getInitialScope = (value) => scopeOptions.filter((opt) => opt.value === value)
const getInitialTone = (value) => toneOptions.filter((opt) => opt.value === value)

/**
 *
 * @param {string} private_metadata
 * @return {ModalView}
 */
const getRefineModal = ({ private_metadata, initialText = [], initialScope, initialTone, isAgain = false, initialCommandText = "" }) => {
  const { isRefineFlow, refineAdditionalContext } = JSON.parse(private_metadata)
  return {
    type: "modal",
    callback_id: "refine_text_modal",
    external_id: getExternalId("refine_modal_external_id"),
    private_metadata,
    title: {
      type: "plain_text",
      text: "Alfred, Your Wordsmith!",
      emoji: true,
    },
    submit: {
      type: "plain_text",
      text: "Refine Text, Alfred",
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
          text: "Enhance your writing with my help! I’ll improve clarity, adjust the tone, and correct any grammatical errors to make sure your text makes an impact.",
        },
      },
      {
        type: "input",
        block_id: "rich_text_block",
        label: {
          type: "plain_text",
          text: "Text to Refine",
        },
        element: {
          type: "rich_text_input",
          action_id: "rich_text_input_action",

          // initial_value: { type: "rich_text", elements: [{ type: "rich_text_section", elements: [{ type: "text", text: "hello" }] }] },
          initial_value: initialCommandText
            ? { type: "rich_text", elements: [{ type: "rich_text_section", elements: [{ type: "text", text: initialCommandText }] }] }
            : { type: "rich_text", elements: initialText },
          dispatch_action_config: {
            trigger_actions_on: ["on_enter_pressed"],
          },
          focus_on_load: true,
        },
      },
      {
        type: "input",
        block_id: "style_selection",
        element: {
          type: "static_select",
          placeholder: {
            type: "plain_text",
            text: "Select a scope",
            emoji: true,
          },
          options: scopeOptions,
          initial_option: getInitialScope(initialScope)[0],
          action_id: "scope",
        },
        label: {
          type: "plain_text",
          text: "Choose how you'd like to adjust your text",
          emoji: true,
        },
      },
      {
        type: "input",
        block_id: "tone_selection",
        element: {
          type: "static_select",
          placeholder: {
            type: "plain_text",
            text: "Select a tone",
            emoji: true,
          },
          options: toneOptions,
          initial_option: getInitialTone(initialTone)[0],
          action_id: "tone",
        },
        label: {
          type: "plain_text",
          text: "Select the desired tone for your text",
          emoji: true,
        },
      },
      ...(isAgain
        ? [
            {
              type: "section",
              text: {
                type: "mrkdwn",
                text: "Feel free to provide me with extra details or context—I'll use it to better understand your needs and tailor my assistance accordingly.",
              },
            },
            {
              type: "input",
              optional: true,
              block_id: "more_details_input",
              label: {
                type: "plain_text",
                text: "More Details",
              },
              element: {
                type: "plain_text_input",
                multiline: true,
                action_id: "more_details_input_action",
                initial_value: refineAdditionalContext || "",
                max_length: 1200,
              },
            },
          ]
        : []),
      ...(!isRefineFlow
        ? [
            {
              type: "section",
              text: { type: "mrkdwn", text: "Do you want to modify your request?" },
              accessory: {
                type: "button",
                text: { type: "plain_text", text: "Go Back" },
                action_id: "back_to_main_screen",
              },
            },
          ]
        : []),
    ],
  }
}

const getRefineResultModal = ({ elements, private_metadata }) => {
  const { type } = JSON.parse(private_metadata)
  return {
    type: "modal",
    private_metadata,
    callback_id: "aaa_result_modal",
    notify_on_close: true,
    external_id: getExternalId("refine_result_modal"),
    title: {
      type: "plain_text",
      text: "Voilà, My Suggestion",
      emoji: true,
    },
    submit: {
      type: "plain_text",
      text: "Let's Do, Alfred",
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
          text: "I've polished your text for better clarity and impact.",
        },
      },
      {
        type: "input",
        block_id: "rich_text_block",
        label: {
          type: "plain_text",
          text: "Refined Text",
        },
        element: {
          type: "rich_text_input",
          action_id: "rich_text_input_action",
          initial_value: { type: "rich_text", elements },
          dispatch_action_config: {
            trigger_actions_on: ["on_character_entered"],
          },
          focus_on_load: true,
        },
      },
      {
        type: "section",
        text: { type: "mrkdwn", text: "Do you want to adjust any options?" },
        accessory: {
          type: "button",
          text: { type: "plain_text", text: "Go Back" },
          action_id: "refine_again_text_button",
        },
      },
      ...feedbackBlocks,
      ...getSendMessageDropdown(type),
    ],
  }
}

module.exports = { getRefineModal, getRefineResultModal }

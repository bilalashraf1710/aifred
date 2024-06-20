const { feedbackBlocks, getSendMessageDropdown } = require("./askAifredResultBlocks")

const options = [
  {
    text: {
      type: "mrkdwn",
      text: ":zap: *TL;DR;* - Get the essentials. Quick, concise summary.",
    },
    value: "tldr",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":white_check_mark: *Bullet Points* - Key details at a glance in easy-to-read points.",
    },
    value: "bullet_points",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":book: *Story* - Comprehensive summary with full context and details.",
    },
    value: "full_narrative",
  },
]

const checkboxOptions = [
  {
    text: {
      type: "mrkdwn",
      text: ":calendar: Include Dates",
    },
    value: "include_dates",
  },
]

const getSummarizeBlock = (private_metadata, initial_option = "tldr", isDateIncluded) => ({
  type: "modal",
  private_metadata,
  callback_id: "summarize_select",
  external_id: "summarize_view",
  title: {
    type: "plain_text",
    text: "Pick Your Summary Style",
    emoji: true,
  },
  submit: {
    type: "plain_text",
    text: "Summarize, Alfred",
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
      block_id: "summarize_options",
      text: {
        type: "mrkdwn",
        text: "How should I summarize? Select your preferred style below:",
      },
      accessory: {
        type: "radio_buttons",
        options,
        action_id: "acknowledgeable_summary_style",
        initial_option: initial_option ? options.find((opt) => opt.value === initial_option) : options[0],
      },
    },
    {
      type: "section",
      block_id: "date_checkbox",
      text: {
        type: "mrkdwn",
        text: "More Ways to Customize Your Summary:",
      },
      accessory: {
        type: "checkboxes",
        initial_options: isDateIncluded === "Yes" ? checkboxOptions : undefined,
        options: checkboxOptions,
        action_id: "acknowledgeable_additional_options",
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
})

const changeSummaryStyleBlocks = [
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Do you want to adjust any options?",
    },
    accessory: {
      type: "button",
      text: {
        type: "plain_text",
        text: "Go Back",
      },
      action_id: "change_style_text_button",
    },
  },
]

const getSummaryResultModal = (elements, private_metadata) => {
  const { type } = JSON.parse(private_metadata)
  return {
    type: "modal",
    private_metadata,
    callback_id: "aaa_result_modal",
    external_id: "aaa_summary_result_modal_",
    title: {
      type: "plain_text",
      text: "Voilà, Your Summary",
      emoji: true,
    },
    submit: {
      type: "plain_text",
      text: "DM To Me, Alfred",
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
          text: "I've condensed the information to give you a clear overview.",
        },
      },
      {
        type: "input",
        block_id: "rich_text_block",
        label: {
          type: "plain_text",
          text: "Summarized Text",
        },
        element: {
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
        },
      },
      ...changeSummaryStyleBlocks,
      ...feedbackBlocks,
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: "\n\n",
          },
        ],
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: "If you click *DM To Me, Alfred*, I’ll send the summary directly to you via a *private message* in Slack. It will appear as if it's coming directly from me, *@Alfred*, to you.",
          },
        ],
      },
      ...getSendMessageDropdown(type),
    ],
  }
}

module.exports = { getSummarizeBlock, changeSummaryStyleBlocks, getSummaryResultModal }

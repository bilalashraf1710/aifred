const getSummarizeBlock = ({ private_metadata }) => ({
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
        options: [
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
        ],
        action_id: "summary_style",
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
        options: [
          {
            text: {
              type: "mrkdwn",
              text: ":calendar: Include Dates",
            },
            value: "include_dates",
          },
        ],
        action_id: "additional_options",
      },
    },
  ],
})

const changeSummaryStyleBlocks = [
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Would you like to change the style?\n_e.g. TLDR, Bullet Points, Story or Include Dates_",
    },
    accessory: {
      type: "button",
      text: {
        type: "plain_text",
        text: "Change Style, Alfred",
      },
      action_id: "change_style_text_button",
    },
  },
]

module.exports = { getSummarizeBlock, changeSummaryStyleBlocks }

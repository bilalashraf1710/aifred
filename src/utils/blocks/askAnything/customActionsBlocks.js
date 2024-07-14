const { getExternalId } = require("../../askAifredAnything")
const { feedbackBlocks, getRichTextBlock, getSendMessageDropdown } = require("./askAifredResultBlocks")

const noActionBlock = (private_metadata) => ({
  type: "modal",
  private_metadata,
  external_id: getExternalId("no_actions_block"),
  title: {
    type: "plain_text",
    text: "No Action Yet",
    emoji: true,
  },
  close: {
    type: "plain_text",
    text: "Close",
    emoji: true,
  },
  blocks: [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "Oh no :see_no_evil:, it looks like you haven't set up any custom actions yet. Let's create one now!",
      },
      accessory: {
        type: "button",
        text: {
          type: "plain_text",
          text: "Create Action, Alfred",
        },
        action_id: "create_action_button",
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

const getActionsModal = ({ actions, private_metadata, defaultOption }) => {
  const options = actions.map(({ id, name, description }) => {
    return {
      text: {
        type: "mrkdwn",
        text: `${name} ${description ? ` - ${description}` : ""}`,
      },
      value: id,
    }
  })

  return {
    type: "modal",
    callback_id: "custom_action_selected",
    external_id: getExternalId("show_custom_actions"),
    private_metadata,
    title: {
      type: "plain_text",
      text: "Run Your Custom Action",
      emoji: true,
    },
    submit: {
      type: "plain_text",
      text: "Execute Action, Alfred",
      emoji: true,
    },
    close: {
      type: "plain_text",
      text: "Cancel",
      emoji: true,
    },
    blocks: [
      {
        block_id: "custom_action_list",
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Are you ready to see your custom actions in action? Just select one from your list, and I'll take care of the rest, making your tasks smoother and more efficient.",
        },
        accessory: {
          type: "radio_buttons",
          options,
          initial_option: options.find((opt) => opt.value === (defaultOption || options[0].value)),
          action_id: "acknowledgeable_list_actions",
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

const getBlocks = ({ flow, elements, type }) => [
  { type: "section", text: { type: "mrkdwn", text: "Here's your answer" } },
  ...getRichTextBlock({ flow, elements }),
  {
    type: "section",
    text: { type: "mrkdwn", text: "Do you want to adjust any options?" },
    accessory: {
      type: "button",
      text: { type: "plain_text", text: "Go Back" },
      action_id: "go_back_custom_action_result",
    },
  },
  ...feedbackBlocks,
  ...getSendMessageDropdown(type),
]

const getCustomActionResultModal = (elements = [], private_metadata, flow) => {
  const { type } = JSON.parse(private_metadata)
  const title = "Voilà, Your Answer!"
  const blocks = getBlocks({ flow, elements, type })

  return {
    type: "modal",
    private_metadata,
    callback_id: "aaa_result_modal",
    external_id: getExternalId("aaa_result_modal_e"),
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

module.exports = { noActionBlock, getActionsModal, getCustomActionResultModal }

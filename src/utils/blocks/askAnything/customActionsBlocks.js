const noActionBlock = (private_metadata) => ({
  type: "modal",
  private_metadata,
  external_id: "no_actions_block",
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
      text: {
        type: "mrkdwn",
        text: "Need to review other options or adjust settings? Let's head back to the main menu.",
      },
      accessory: {
        type: "button",
        text: {
          type: "plain_text",
          text: "Go Back, Alfred",
        },
        action_id: "back_button",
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
})

const getActionsModal = ({ actions, private_metadata }) => {
  const options = actions.map(({ id, name, description }) => {
    return {
      text: {
        type: "mrkdwn",
        text: `${name} - ${description}`,
      },
      value: id,
    }
  })

  return {
    type: "modal",
    callback_id: "custom_action_selected",
    external_id: "show_custom_actions",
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
          action_id: "list_actions",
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
module.exports = { noActionBlock, getActionsModal }

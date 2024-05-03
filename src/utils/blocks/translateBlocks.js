const getTranslateBlock = ({ private_metadata, type }) => {
  let initial_option, options

  if (type === "message") {
    options = [
      {
        text: {
          type: "plain_text",
          text: "This message",
        },
        value: "this_message",
      },
      {
        text: {
          type: "plain_text",
          text: "This message and responses",
        },
        value: "message_and_response",
      },
    ]
    initial_option = {
      text: {
        type: "plain_text",
        text: "This message",
      },
      value: "this_message",
    }
  } else if (type === "global" || type === "command") {
    options = [
      {
        text: {
          type: "plain_text",
          text: "Unread messages (and responses)",
        },
        value: "unread_messages",
      },
      {
        text: {
          type: "plain_text",
          text: "Last 7 days",
        },
        value: "last_7_days",
      },
      {
        text: {
          type: "plain_text",
          text: "Latest message (and responses)",
        },
        value: "latest_message",
      },
      {
        text: {
          type: "plain_text",
          text: "Custom dates...",
        },
        value: "custom_dates",
      },
    ]
    initial_option = {
      text: {
        type: "plain_text",
        text: "Unread messages (and responses)",
      },
      value: "unread_messages",
    }
  }

  return {
    type: "modal",
    callback_id: "translate_modal",
    private_metadata,
    title: {
      type: "plain_text",
      text: "Translate",
    },
    submit: {
      type: "plain_text",
      text: "Let's Go, Alfred",
    },
    close: {
      type: "plain_text",
      text: "Close",
    },
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Do you want to translate a free text?",
        },
        accessory: {
          action_id: "translate_free_text_button",
          type: "button",
          text: {
            type: "plain_text",
            text: "Yes, Alfred",
          },
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Or please let me know where and what messages I should translate:",
        },
      },
      {
        type: "input",
        block_id: "channel_select",
        element: {
          type: "conversations_select",
          default_to_current_conversation: true,
          placeholder: {
            type: "plain_text",
            text: "Select a channel or conversation",
          },
          action_id: "channel_select_action",
          filter: {
            include: ["public", "private", "mpim", "im"],
            exclude_bot_users: true,
          },
        },
        label: {
          type: "plain_text",
          text: "Which channel or conversation should I translate?",
        },
      },
      {
        type: "input",
        block_id: "message_context",
        element: {
          type: "static_select",
          placeholder: {
            type: "plain_text",
            text: "Select an option",
          },
          initial_option,
          options,
          action_id: "message_context_action",
        },
        label: {
          type: "plain_text",
          text: "Which messages should I translate?",
        },
      },
    ],
  }
}

const getFreeTextBlock = () => {
  return {
    type: "modal",
    callback_id: "translateFreeTextModal",
    title: {
      type: "plain_text",
      text: "Translate",
    },
    submit: {
      type: "plain_text",
      text: "Let's Go, Alfred!",
    },
    close: {
      type: "plain_text",
      text: "Close",
    },
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Great! Just write your message and select your target language, I’ll handle the rest. Don’t worry, I can automatically translate from any language. :wink:",
        },
      },

      {
        type: "input",
        element: {
          type: "plain_text_input",
          multiline: true,
          action_id: "plain_text_input_action",
        },
        label: {
          type: "plain_text",
          text: "Text To Translate",
          emoji: true,
        },
      },
      {
        type: "input",
        block_id: "language_to",
        element: {
          type: "static_select",
          placeholder: {
            type: "plain_text",
            text: "Select target language",
          },
          options: [
            {
              text: {
                type: "plain_text",
                text: "English",
              },
              value: "en",
            },
            {
              text: {
                type: "plain_text",
                text: "Spanish",
              },
              value: "es",
            },
            {
              text: {
                type: "plain_text",
                text: "French",
              },
              value: "fr",
            },
            {
              text: {
                type: "plain_text",
                text: "German",
              },
              value: "de",
            },
            {
              text: {
                type: "plain_text",
                text: "Chinese",
              },
              value: "zh",
            },
          ],
          action_id: "language_to_select",
        },
        label: {
          type: "plain_text",
          text: "To Language",
        },
      },
    ],
  }
}

const getSelectLanguageModal = ({ private_metadata }) => {
  return {
    type: "modal",
    callback_id: "selectLanguageModal",
    private_metadata,
    title: {
      type: "plain_text",
      text: "Translate",
    },
    submit: {
      type: "plain_text",
      text: "Let's Go, Alfred!",
    },
    close: {
      type: "plain_text",
      text: "Close",
    },
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Great! Just select your target language and I’ll handle the rest.\nDon’t worry, I can automatically translate from any language. :wink:",
        },
      },
      {
        type: "input",
        block_id: "language_to",
        element: {
          type: "static_select",
          placeholder: {
            type: "plain_text",
            text: "Select target language",
          },
          options: [
            {
              text: {
                type: "plain_text",
                text: "English",
              },
              value: "en",
            },
            {
              text: {
                type: "plain_text",
                text: "Spanish",
              },
              value: "es",
            },
            {
              text: {
                type: "plain_text",
                text: "French",
              },
              value: "fr",
            },
            {
              text: {
                type: "plain_text",
                text: "German",
              },
              value: "de",
            },
            {
              text: {
                type: "plain_text",
                text: "Chinese",
              },
              value: "zh",
            },
          ],
          action_id: "language_to_select",
        },
        label: {
          type: "plain_text",
          text: "To Language",
        },
      },
    ],
  }
}

const getTranslationResultModal = (elements = [], private_metadata) => {
  return {
    type: "modal",
    private_metadata,
    callback_id: "translationResultModal",
    title: {
      type: "plain_text",
      text: "Voilà, Your Answer!",
    },
    submit: {
      type: "plain_text",
      text: "Send As Me, Alfred",
    },
    close: {
      type: "plain_text",
      text: "Close",
    },
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Here's your translation!\nIf you need adjustments or more translations, just let me know.",
        },
      },
      {
        type: "input",
        block_id: "rich_text_block",
        label: {
          type: "plain_text",
          text: "Translated Text",
        },
        element: {
          type: "rich_text_input",
          action_id: "rich_text_input_action",
          initial_value: {
            type: "rich_text",
            elements: [
              {
                type: "rich_text_list",
                elements,
                style: "bullet",
                indent: 0,
                border: 1,
              },
            ],
          },
          dispatch_action_config: {
            trigger_actions_on: ["on_character_entered"],
          },
          focus_on_load: true,
        },
      },
      {
        type: "input",
        block_id: "feedback_select",
        element: {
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
          ],
          action_id: "feedback_action",
        },
        label: {
          type: "plain_text",
          text: "Curious to know, how well did I do?",
        },
      },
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
            text: "If you click *Send As Me, Alfred*, I'll post the text in the Slack channel *#xyz* as a *Reply in thread* written by you. It won't appear as me, Alfred, your AI-butler.",
          },
        ],
      },
    ],
  }
}

module.exports = { getTranslateBlock, getFreeTextBlock, getSelectLanguageModal, getTranslationResultModal }

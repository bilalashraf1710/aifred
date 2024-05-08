const { AskAnythingType, MessageContext } = require("../enums/askAnything.enum")

const languages = [
  {
    text: {
      type: "plain_text",
      text: "Arabic",
    },
    value: "ar",
  },
  {
    text: {
      type: "plain_text",
      text: "Bengali",
    },
    value: "bn",
  },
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
      text: "Gujarati",
    },
    value: "gu",
  },
  {
    text: {
      type: "plain_text",
      text: "Hindi",
    },
    value: "hi",
  },
  {
    text: {
      type: "plain_text",
      text: "Indonesian",
    },
    value: "id",
  },
  {
    text: {
      type: "plain_text",
      text: "Italian",
    },
    value: "it",
  },
  {
    text: {
      type: "plain_text",
      text: "Japanese",
    },
    value: "ja",
  },
  {
    text: {
      type: "plain_text",
      text: "Javanese",
    },
    value: "jv",
  },
  {
    text: {
      type: "plain_text",
      text: "Korean",
    },
    value: "ko",
  },
  {
    text: {
      type: "plain_text",
      text: "Malay",
    },
    value: "ms",
  },
  {
    text: {
      type: "plain_text",
      text: "Mandarin Chinese",
    },
    value: "zh",
  },
  {
    text: {
      type: "plain_text",
      text: "Marathi",
    },
    value: "mr",
  },
  {
    text: {
      type: "plain_text",
      text: "Persian",
    },
    value: "fa",
  },
  {
    text: {
      type: "plain_text",
      text: "Polish",
    },
    value: "pl",
  },
  {
    text: {
      type: "plain_text",
      text: "Portuguese",
    },
    value: "pt",
  },
  {
    text: {
      type: "plain_text",
      text: "Punjabi",
    },
    value: "pa",
  },
  {
    text: {
      type: "plain_text",
      text: "Russian",
    },
    value: "ru",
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
      text: "Tamil",
    },
    value: "ta",
  },
  {
    text: {
      type: "plain_text",
      text: "Telugu",
    },
    value: "te",
  },
  {
    text: {
      type: "plain_text",
      text: "Thai",
    },
    value: "th",
  },
  {
    text: {
      type: "plain_text",
      text: "Turkish",
    },
    value: "tr",
  },
  {
    text: {
      type: "plain_text",
      text: "Ukrainian",
    },
    value: "uk",
  },
  {
    text: {
      type: "plain_text",
      text: "Urdu",
    },
    value: "ur",
  },
  {
    text: {
      type: "plain_text",
      text: "Vietnamese",
    },
    value: "vi",
  },
  {
    text: {
      type: "plain_text",
      text: "Wu",
    },
    value: "wuu",
  },
  {
    text: {
      type: "plain_text",
      text: "Yoruba",
    },
    value: "yo",
  },
]

const getTranslateBlock = ({ private_metadata, type }) => {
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
          initial_option:
            type === AskAnythingType.MESSAGE
              ? {
                  text: {
                    type: "plain_text",
                    text: "This message",
                  },
                  value: MessageContext.THIS_MESSAGE,
                }
              : {
                  text: {
                    type: "plain_text",
                    text: "Unread messages (and responses)",
                  },
                  value: MessageContext.UNREAD_MESSAGES,
                },
          options:
            type === AskAnythingType.MESSAGE
              ? [
                  {
                    text: {
                      type: "plain_text",
                      text: "This message",
                    },
                    value: MessageContext.THIS_MESSAGE,
                  },
                  {
                    text: {
                      type: "plain_text",
                      text: "This message and responses",
                    },
                    value: MessageContext.MESSAGE_AND_RESPONSE,
                  },
                ]
              : [
                  {
                    text: {
                      type: "plain_text",
                      text: "Unread messages (and responses)",
                    },
                    value: MessageContext.UNREAD_MESSAGES,
                  },
                  {
                    text: {
                      type: "plain_text",
                      text: "Last 7 days",
                    },
                    value: MessageContext.LAST_7_DAYS,
                  },
                  {
                    text: {
                      type: "plain_text",
                      text: "Latest message (and responses)",
                    },
                    value: MessageContext.LATEST_MESSAGES,
                  },
                  //   {
                  //     text: {
                  //       type: "plain_text",
                  //       text: "Custom dates...",
                  //     },
                  //     value: MessageContext.CUSTOM_DATES,
                  //   },
                ],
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

const getFreeTextBlock = (private_metadata = "") => {
  return {
    type: "modal",
    callback_id: "translate_free_text_modal",
    external_id: "free_text",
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
          options: languages,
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
    callback_id: "select_language_modal",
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
          options: languages,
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

module.exports = { getTranslateBlock, getFreeTextBlock, getSelectLanguageModal }

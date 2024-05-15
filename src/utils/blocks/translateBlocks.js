const { ModalView } = require("@slack/bolt")

const languages = [
  { text: { type: "plain_text", text: "Arabic" }, value: "ar" },
  { text: { type: "plain_text", text: "Bengali" }, value: "bn" },
  { text: { type: "plain_text", text: "English" }, value: "en" },
  { text: { type: "plain_text", text: "French" }, value: "fr" },
  { text: { type: "plain_text", text: "German" }, value: "de" },
  { text: { type: "plain_text", text: "Gujarati" }, value: "gu" },
  { text: { type: "plain_text", text: "Hindi" }, value: "hi" },
  { text: { type: "plain_text", text: "Indonesian" }, value: "id" },
  { text: { type: "plain_text", text: "Italian" }, value: "it" },
  { text: { type: "plain_text", text: "Japanese" }, value: "ja" },
  { text: { type: "plain_text", text: "Javanese" }, value: "jv" },
  { text: { type: "plain_text", text: "Korean" }, value: "ko" },
  { text: { type: "plain_text", text: "Malay" }, value: "ms" },
  { text: { type: "plain_text", text: "Mandarin Chinese" }, value: "zh" },
  { text: { type: "plain_text", text: "Marathi" }, value: "mr" },
  { text: { type: "plain_text", text: "Persian" }, value: "fa" },
  { text: { type: "plain_text", text: "Polish" }, value: "pl" },
  { text: { type: "plain_text", text: "Portuguese" }, value: "pt" },
  { text: { type: "plain_text", text: "Punjabi" }, value: "pa" },
  { text: { type: "plain_text", text: "Russian" }, value: "ru" },
  { text: { type: "plain_text", text: "Spanish" }, value: "es" },
  { text: { type: "plain_text", text: "Tamil" }, value: "ta" },
  { text: { type: "plain_text", text: "Telugu" }, value: "te" },
  { text: { type: "plain_text", text: "Thai" }, value: "th" },
  { text: { type: "plain_text", text: "Turkish" }, value: "tr" },
  { text: { type: "plain_text", text: "Ukrainian" }, value: "uk" },
  { text: { type: "plain_text", text: "Urdu" }, value: "ur" },
  { text: { type: "plain_text", text: "Vietnamese" }, value: "vi" },
  { text: { type: "plain_text", text: "Wu" }, value: "wuu" },
  { text: { type: "plain_text", text: "Yoruba" }, value: "yo" },
]

const getDescription = (selectedOption) => {
  const text = "Please let me know where and what messages I should "
  switch (selectedOption) {
    case SelectedOption.ASK:
    case SelectedOption.CUSTOM_ACTIONS:
      return `${text} focus on`
    case SelectedOption.ELABORATE:
      return `${text} elaborate`
    case SelectedOption.TRANSLATE:
      return `${text} translate`
    case SelectedOption.SUMMARIZE:
      return `${text} summarize`
  }
}
const getChannelSelectText = (selectedOption) => {
  const text = "Which channel or conversation should I "
  switch (selectedOption) {
    case SelectedOption.ASK:
    case SelectedOption.CUSTOM_ACTIONS:
      return `${text} check`
    case SelectedOption.ELABORATE:
      return `${text} elaborate`
    case SelectedOption.TRANSLATE:
      return `${text} translate`
    case SelectedOption.SUMMARIZE:
      return `${text} summarize`
  }
}
const getMessageSelectText = (selectedOption) => {
  const text = "Which messages should I "
  switch (selectedOption) {
    case SelectedOption.ASK:
    case SelectedOption.CUSTOM_ACTIONS:
      return `${text} look at`
    case SelectedOption.ELABORATE:
      return `${text} elaborate`
    case SelectedOption.TRANSLATE:
      return `${text} translate`
    case SelectedOption.SUMMARIZE:
      return `${text} summarize`
  }
}

const getChannelSelectBlock = ({ private_metadata, type, selectedOption }) => {
  const description = getDescription(selectedOption)
  const channelSelectText = getChannelSelectText(selectedOption)
  const messageSelectText = getMessageSelectText(selectedOption)
  const blocks = [
    {
      type: "section",
      //description
      text: { type: "mrkdwn", text: description },
      //       text: { type: "mrkdwn", text: "Or please let me know where and what messages I should translate:" },
    },
    {
      type: "input",
      block_id: "aaa_channel_select",
      element: {
        type: "conversations_select",
        default_to_current_conversation: true,
        placeholder: { type: "plain_text", text: "Select a channel or conversation" },
        action_id: "channel_select_action",
        filter: { include: ["public", "private", "mpim", "im"], exclude_bot_users: true },
      },
      //Which channel
      label: { type: "plain_text", text: channelSelectText },
      //       label: { type: "plain_text", text: "Which channel or conversation should I translate?" },
    },
    {
      type: "input",
      block_id: "message_context",
      element: {
        type: "static_select",
        placeholder: { type: "plain_text", text: "Select an option" },
        initial_option:
          type === AskAnythingType.MESSAGE
            ? { text: { type: "plain_text", text: "This message" }, value: MessageContext.THIS_MESSAGE }
            : { text: { type: "plain_text", text: "Unread messages (and responses)" }, value: MessageContext.UNREAD_MESSAGES },
        options:
          type === AskAnythingType.MESSAGE
            ? [
                {
                  text: { type: "plain_text", text: "This message" },
                  value: MessageContext.THIS_MESSAGE,
                },
                {
                  text: { type: "plain_text", text: "This message and responses" },
                  value: MessageContext.MESSAGE_AND_RESPONSE,
                },
              ]
            : [
                {
                  text: { type: "plain_text", text: "Unread messages (and responses)" },
                  value: MessageContext.UNREAD_MESSAGES,
                },
                {
                  text: { type: "plain_text", text: "Last 7 days" },
                  value: MessageContext.LAST_7_DAYS,
                },
                {
                  text: { type: "plain_text", text: "Latest message (and responses)" },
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
      //Which messages
      label: { type: "plain_text", text: messageSelectText },
      //       label: { type: "plain_text", text: "Which messages should I translate?" },
    },
  ]
  if (selectedOption === SelectedOption.TRANSLATE) {
    blocks.unshift(
      {
        type: "section",
        text: { type: "mrkdwn", text: "Do you want to translate a free text?" },
        accessory: {
          action_id: "translate_free_text_button",
          type: "button",
          text: { type: "plain_text", text: "Yes, Alfred" },
        },
      },
      { type: "divider" }
    )
  }
  const title = getTitle(selectedOption)
  return {
    type: "modal",
    callback_id: "aaa_channel_select",
    private_metadata,
    title,
    submit: { type: "plain_text", text: "Let's Go, Alfred" },
    close: { type: "plain_text", text: "Close" },
    blocks,
  }
}

const getTitle = (flow) => {
  return { type: "plain_text", text: flow[0].toUpperCase() + flow.slice(1) }
}

/**
 * @description The Slack Block Kit for Free Text
 * @param {string} private_metadata
 * @returns {ModalView}
 */
const getFreeTextBlock = (private_metadata = "") => {
  return {
    type: "modal",
    callback_id: "translate_free_text_modal",
    external_id: "free_text",
    private_metadata,
    title: { type: "plain_text", text: "Translate" },
    submit: { type: "plain_text", text: "Let's Go, Alfred!" },
    close: { type: "plain_text", text: "Close" },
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
        element: { type: "plain_text_input", multiline: true, action_id: "plain_text_input_action" },
        label: { type: "plain_text", text: "Text To Translate", emoji: true },
      },
      {
        type: "input",
        block_id: "language_to",
        element: {
          type: "static_select",
          placeholder: { type: "plain_text", text: "Select target language" },
          options: languages,
          action_id: "language_to_select",
        },
        label: { type: "plain_text", text: "To Language" },
      },
    ],
  }
}

/**
 * @description The Slack Block Kit for Language Select
 * @param {*} param
 * @param {string} param.private_metadata
 * @returns {ModalView}
 */
const getSelectLanguageModal = ({ private_metadata }) => {
  return {
    type: "modal",
    callback_id: "translate_select_language_modal",
    private_metadata,
    title: { type: "plain_text", text: "Translate" },
    submit: { type: "plain_text", text: "Let's Go, Alfred!" },
    close: { type: "plain_text", text: "Close" },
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
          placeholder: { type: "plain_text", text: "Select target language" },
          options: languages,
          action_id: "language_to_select",
        },
        label: { type: "plain_text", text: "To Language" },
      },
    ],
  }
}

module.exports = { getFreeTextBlock, getSelectLanguageModal }

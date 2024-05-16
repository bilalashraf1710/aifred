const { AskAnythingType } = require("../enums/askAnything.enum")
const { SelectedOption } = require("../enums/askAnything.enum")
const {
  languages,
  messageOptions,
  globalOptions,
  close,
  getDescription,
  getChannelSelectText,
  getMessageSelectText,
  getInitialLanguage,
  getInitialMessageContext,
  getTitle,
} = require("../askAifredAnything/translation")

const getChannelSelectBlock = ({ private_metadata, type, selectedOption }) => {
  const blocks = [
    {
      type: "section",
      text: { type: "mrkdwn", text: getDescription(selectedOption) },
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
      label: { type: "plain_text", text: getChannelSelectText(selectedOption) },
    },
    {
      type: "input",
      block_id: "message_context",
      element: {
        type: "static_select",
        placeholder: { type: "plain_text", text: "Select an option" },
        initial_option: getInitialMessageContext({ type, messageContext: private_metadata.metaMessageContext }),
        options: type === AskAnythingType.MESSAGE ? messageOptions : globalOptions,
        action_id: "message_context_action",
      },
      label: { type: "plain_text", text: getMessageSelectText(selectedOption) },
    },
  ]
  if (selectedOption === SelectedOption.TRANSLATE)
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

  return {
    type: "modal",
    callback_id: "aaa_channel_select",
    private_metadata: JSON.stringify(private_metadata),
    title: getTitle(selectedOption),
    submit: { type: "plain_text", text: "Let's Go, Alfred" },
    close,
    blocks,
  }
}

const getFreeTextBlock = (private_metadata = {}) => ({
  type: "modal",
  callback_id: "translate_free_text_modal",
  external_id: "free_text",
  private_metadata: JSON.stringify(private_metadata),
  title: { type: "plain_text", text: "Translate" },
  submit: { type: "plain_text", text: "Let's Go, Alfred!" },
  close,
  blocks: [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "Great! Just write your message and select your target language, I’ll handle the rest. Don’t worry, I can automatically translate from any language. :wink:",
      },
    },

    {
      block_id: "free_text",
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
        initial_option: getInitialLanguage({ language: private_metadata.metaLanguage }),
        options: languages,
        action_id: "language_to_select",
      },
      label: { type: "plain_text", text: "To Language" },
    },
  ],
})

const getSelectLanguageModal = ({ private_metadata }) => ({
  type: "modal",
  callback_id: "translate_select_language_modal",
  private_metadata: JSON.stringify(private_metadata),
  title: { type: "plain_text", text: "Translate" },
  submit: { type: "plain_text", text: "Let's Go, Alfred!" },
  close,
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
        initial_option: getInitialLanguage({ language: private_metadata.metaLanguage }),
        options: languages,
        action_id: "language_to_select",
      },
      label: { type: "plain_text", text: "To Language" },
    },
  ],
})

module.exports = { getChannelSelectBlock, getFreeTextBlock, getSelectLanguageModal }

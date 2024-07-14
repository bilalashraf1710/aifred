const { ModalView } = require("@slack/bolt")
const { feedbackBlocks, getResultTitle, getRichTextBlock, getSendMessageDropdown } = require("./askAifredResultBlocks")

const getExternalId = (id) => {
  const milli = new Date().getTime()
  return id + milli
}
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

const getInitialLanguage = ({ language = "English" }) => languages.find((lang) => lang.text.text === language)

/**
 * @description The Slack Block Kit for Free Text
 * @param {string} private_metadata
 * @param {string} metaLanguage
 * @returns {ModalView}
 */
const getFreeTextBlock = (initial_value, private_metadata, metaLanguage) => {
  return {
    type: "modal",
    callback_id: "translate_free_text_modal",
    external_id: getExternalId("free_text_external"),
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
        block_id: "free_text",
        type: "input",
        element: { type: "plain_text_input", multiline: true, action_id: "plain_text_input_action", initial_value },
        label: { type: "plain_text", text: "Text To Translate", emoji: true },
      },
      {
        type: "input",
        block_id: "language_to",
        element: {
          type: "static_select",
          placeholder: { type: "plain_text", text: "Select target language" },
          initial_option: getInitialLanguage({ language: metaLanguage }),
          options: languages,
          action_id: "language_to_select",
        },
        label: { type: "plain_text", text: "To Language" },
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

/**
 * @description The Slack Block Kit for Language Select
 * @param {string} private_metadata
 * @returns {ModalView}
 */
const getSelectLanguageModal = (private_metadata) => {
  const { metaLanguage, language } = JSON.parse(private_metadata)

  return {
    type: "modal",
    callback_id: "translate_select_language_modal",
    external_id: getExternalId("translation_language_select"),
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
          initial_option: getInitialLanguage({ language: language || metaLanguage }),
          options: languages,
          action_id: "language_to_select",
        },
        label: { type: "plain_text", text: "To Language" },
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
  {
    type: "section",
    text: { type: "mrkdwn", text: "Here's your translation!\nIf you need adjustments or more translations, just let me know." },
  },
  ...getRichTextBlock({ flow, elements }),
  {
    type: "section",
    text: { type: "mrkdwn", text: "Do you want to adjust any options?" },
    accessory: {
      type: "button",
      text: { type: "plain_text", text: "Go Back" },
      action_id: "translation_result_go_back",
    },
  },
  ...feedbackBlocks,
  ...getSendMessageDropdown(type),
]

const getTranslateResultModal = (elements = [], private_metadata, flow) => {
  const { type } = JSON.parse(private_metadata)
  const title = getResultTitle(flow)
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
module.exports = { getFreeTextBlock, getTranslateResultModal, getSelectLanguageModal }

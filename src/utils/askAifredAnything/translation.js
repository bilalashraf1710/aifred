const { AskAnythingType, MessageContext } = require("../enums/askAnything.enum")
const { SelectedOption } = require("../enums/askAnything.enum")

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

const messageOptions = [
  {
    text: { type: "plain_text", text: "This message" },
    value: MessageContext.THIS_MESSAGE,
  },
  {
    text: { type: "plain_text", text: "This message and responses" },
    value: MessageContext.MESSAGE_AND_RESPONSE,
  },
]

const globalOptions = [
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
]

const close = { type: "plain_text", text: "Close" }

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

const createLanguageObject = ({ language }) => languages.find((l) => l.text.text === language)

const getInitialLanguage = ({ language }) =>
  !!language ? createLanguageObject({ language }) : { text: { type: "plain_text", text: "English" }, value: "en" }

const getInitialMessageContext = ({ type, messageContext }) =>
  type === AskAnythingType.MESSAGE
    ? messageOptions.find((opt) => opt.value === messageContext) || messageOptions[0]
    : globalOptions.find((opt) => opt.value === messageContext) || globalOptions[0]

const getTitle = (flow) => ({ type: "plain_text", text: flow[0].toUpperCase() + flow.slice(1) })

module.exports = {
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
}

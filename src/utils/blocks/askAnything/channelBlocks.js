const { SelectedOption, AskAnythingType, MessageContext } = require("../../enums/askAnything.enum")

/**
 * @param {string} selectedOption
 * @returns {string}
 */
const getDescription = (selectedOption) => {
  const text = "Please let me know where and what messages I should"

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

/**
 * @param {string} selectedOption
 * @returns {string}
 */
const getChannelSelectText = (selectedOption) => {
  const text = "Which channel or conversation should I"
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

/**
 * @param {string} selectedOption
 * @returns {string}
 */
const getMessageSelectText = (selectedOption) => {
  const text = "Which messages should I"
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

/**
 *
 * @param {AskAnythingType} type
 */
const getChannelOptions = (type) => {
  if (type === AskAnythingType.MESSAGE) {
    return [
      { text: { type: "plain_text", text: "This message" }, value: MessageContext.THIS_MESSAGE },
      {
        text: { type: "plain_text", text: "This message and responses" },
        value: MessageContext.MESSAGE_AND_RESPONSE,
      },
    ]
  }

  return [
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
  ]
}

/**
 *
 * @param {object} param
 * @param {object} param.private_metadata
 * @param {AskAnythingType} param.type
 * @param {string} param.selectedOption
 * @returns
 */
const getChannelSelectBlock = ({ private_metadata, type, selectedOption }) => {
  const description = getDescription(selectedOption)
  const channelSelectText = getChannelSelectText(selectedOption)
  const messageSelectText = getMessageSelectText(selectedOption)
  const channelOptions = getChannelOptions(type)

  const blocks = [
    { type: "section", text: { type: "mrkdwn", text: description } },
    {
      type: "input",
      block_id: "channel_select",
      element: {
        type: "conversations_select",
        default_to_current_conversation: true,
        placeholder: { type: "plain_text", text: "Select a channel or conversation" },
        action_id: "channel_select_action",
        filter: { include: ["public", "private", "mpim", "im"], exclude_bot_users: true },
      },
      label: { type: "plain_text", text: channelSelectText },
    },
    {
      type: "input",
      block_id: "message_context",
      element: {
        type: "static_select",
        placeholder: { type: "plain_text", text: "Select an option" },
        initial_option: channelOptions[0],
        options: channelOptions,
        action_id: "message_context_action",
      },
      label: { type: "plain_text", text: messageSelectText },
    },
  ]

  //FIXME: instead of hardcoding this send this as parameter.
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

  return {
    type: "modal",
    callback_id: "translate_modal",
    private_metadata,
    title: { type: "plain_text", text: "Translate" },
    submit: { type: "plain_text", text: "Let's Go, Alfred" },
    close: { type: "plain_text", text: "Close" },
    blocks,
  }
}

module.exports = { getChannelSelectBlock }

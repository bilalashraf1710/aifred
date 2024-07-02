const { ModalView } = require("@slack/bolt")
const { AskAnythingType, MessageContext, SelectedOption } = require("../../enums/askAnything.enum")
const { ASK_ANYTHING_RESPONSE_OPTIONS, ASK_ANYTHING_MESSAGE_OPTIONS, ASK_ANYTHING_MESSAGE_RESPONSE_OPTIONS } = require("../../constants")

const ASK_AND_CUSTOM_ACTIONS = [SelectedOption.ASK, SelectedOption.CUSTOM_ACTIONS]

const getMessageContext = (pm) => {
  const { thread, message, hasResponse, type } = pm
  const metaMessageContext = pm?.messageContext || pm?.aaaMeta?.messageContext

  const isResponse = thread !== message
  const channelOptions = getChannelOptions(type, isResponse)
  const defaultOption = channelOptions.find((c) => c.value === metaMessageContext) ?? channelOptions[0]
  const defaultOptionForMessageShortcut = isResponse
    ? ASK_ANYTHING_RESPONSE_OPTIONS[0]
    : !hasResponse
      ? ASK_ANYTHING_MESSAGE_OPTIONS[0]
      : defaultOption

  const channelInitialOption = pm.type === AskAnythingType.MESSAGE ? defaultOptionForMessageShortcut : defaultOption

  return { hasResponse, isResponse, channelInitialOption, channelOptions }
}

/**
 * @param {string} selectedOption
 * @returns {string}
 */
const getDescription = (selectedOption) => {
  const text = "Please let me know where and what messages I should"

  if (ASK_AND_CUSTOM_ACTIONS.includes(selectedOption)) {
    return `${text} focus on`
  }

  return `${text} ${selectedOption.toLowerCase()}`
}

/**
 * @param {string} option
 * @returns {string}
 */
const getChannelSelectText = (option) => {
  const text = "Which channel or conversation should I"

  if (ASK_AND_CUSTOM_ACTIONS.includes(option)) {
    return `${text} check`
  }

  return `${text} ${option.toLowerCase()}`
}

/**
 * @param {string} option
 * @returns {string}
 */
const getMessageSelectText = (option) => {
  const text = "Which messages should I"

  if (ASK_AND_CUSTOM_ACTIONS.includes(option)) {
    return `${text} look at`
  }

  return `${text} ${option.toLowerCase()}`
}
/**
 *
 * @param {string} option
 * @returns {string}
 */
const getTitle = (option) => {
  return option[0]?.toUpperCase() + option?.slice(1)
}

/**
 *
 * @param {AskAnythingType} type
 * @param {boolean} isResponse
 */
const getChannelOptions = (type, isResponse) => {
  if (type === AskAnythingType.MESSAGE && isResponse) return ASK_ANYTHING_RESPONSE_OPTIONS
  if (type === AskAnythingType.MESSAGE) return ASK_ANYTHING_MESSAGE_OPTIONS
  return ASK_ANYTHING_MESSAGE_RESPONSE_OPTIONS
}

/**
 *
 * @param {object} param
 * @param {object} param.private_metadata
 * @param {AskAnythingType} param.type
 * @param {string} param.selectedOption
 * @param {boolean | undefined} param.showFreeText
 * @param {MessageContext} param.metaMessageContext
 * @returns {ModalView}
 */
const getChannelSelectBlock = ({ private_metadata, selectedOption, showFreeText }) => {
  const description = getDescription(selectedOption)
  const channelSelectText = getChannelSelectText(selectedOption)
  const messageSelectText = getMessageSelectText(selectedOption)
  const title = getTitle(selectedOption)

  const { channelInitialOption, channelOptions } = getMessageContext(JSON.parse(private_metadata))

  const blocks = [
    ...(showFreeText
      ? [
          {
            type: "section",
            text: { type: "mrkdwn", text: "Do you want to translate a free text?" },
            accessory: {
              action_id: "translate_free_text_button",
              type: "button",
              text: { type: "plain_text", text: "Yes, Alfred" },
            },
          },
          { type: "divider" },
        ]
      : []),
    { type: "section", text: { type: "mrkdwn", text: description } },
    {
      type: "input",
      block_id: "channel_select",
      element: {
        type: "conversations_select",
        default_to_current_conversation: true,
        placeholder: { type: "plain_text", text: "Select a channel or conversation" },
        action_id: "channel_select_action",
        filter: { include: ["public", "private", "mpim", "im"] },
      },
      label: { type: "plain_text", text: channelSelectText },
    },
    {
      type: "input",
      block_id: "message_context",
      element: {
        type: "static_select",
        placeholder: { type: "plain_text", text: "Select an option" },
        initial_option: channelInitialOption,
        options: channelOptions,
        action_id: "message_context_action",
      },
      label: { type: "plain_text", text: messageSelectText },
    },
    {
      type: "section",
      text: { type: "mrkdwn", text: "Do you want to modify your request?" },
      accessory: {
        type: "button",
        text: { type: "plain_text", text: "Go Back" },
        action_id: "back_to_main_screen",
      },
    },
  ]

  return {
    type: "modal",
    external_id: "_channel_select_and_message_context_select",
    callback_id: "aaa_channel_select",
    private_metadata,
    title: { type: "plain_text", text: title },
    submit: { type: "plain_text", text: "Let's Go, Alfred" },
    close: { type: "plain_text", text: "Close" },
    blocks,
  }
}

module.exports = { getChannelSelectBlock, getChannelOptions, getMessageContext }

const { getTranslateResultModal } = require("../blocks/askAnything/translateBlocks")
const { ASK_ANYTHING_RESPONSE_OPTIONS, ASK_ANYTHING_MESSAGE_OPTIONS, ASK_ANYTHING_MESSAGE_RESPONSE_OPTIONS } = require("../constants")
const { AskAnythingType } = require("../enums/askAnything.enum")

const getOuterElement = (text) => [createRichText(text)]

const createRichText = (text) => ({ type: "rich_text_section", elements: [{ type: "text", text }] })

const updateView = async ({ client, external_id, elements, private_metadata, token }) => {
  const channelInfo = await client.conversations.info({ token, channel: private_metadata.channel })
  const view = getTranslateResultModal(
    elements,
    JSON.stringify(private_metadata),
    private_metadata.selectedOption,
    channelInfo.channel.name
  )

  await client.views.update({ external_id, view })
}

const getMessageContext = (pm) => {
  const { thread, message, hasThreadMessages, type } = pm

  //getting messageContext from pre-filling
  const metaMessageContext = pm?.messageContext || pm?.aaaMeta?.messageContext

  const isThreadMessage = thread !== message

  //channel options according to how aaa was initiated (command, message/global shortcut)
  const channelOptions = getChannelOptions(type, isThreadMessage)

  // default option => command and global shortcut OR top message of a thread (message shortcut)
  const defaultOption = channelOptions.find((c) => c.value === metaMessageContext) ?? channelOptions[0]

  const defaultOptionForMessageShortcut = isThreadMessage
    ? ASK_ANYTHING_RESPONSE_OPTIONS[0] //  threaded message => this response.
    : !hasThreadMessages
      ? ASK_ANYTHING_MESSAGE_OPTIONS[0] // message with zero responses => this message
      : defaultOption // top message of a thread => use previous selection

  const channelInitialOption = pm.type === AskAnythingType.MESSAGE ? defaultOptionForMessageShortcut : defaultOption

  return { hasThreadMessages, isThreadMessage, channelInitialOption, channelOptions }
}

/**
 *
 * @param {AskAnythingType} type
 * @param {boolean} isThreadMessage
 */
const getChannelOptions = (type, isThreadMessage) => {
  if (type === AskAnythingType.MESSAGE && isThreadMessage) return ASK_ANYTHING_RESPONSE_OPTIONS
  if (type === AskAnythingType.MESSAGE) return ASK_ANYTHING_MESSAGE_OPTIONS
  return ASK_ANYTHING_MESSAGE_RESPONSE_OPTIONS
}

module.exports = {
  createRichText,
  getOuterElement,
  updateView,
  getMessageContext,
  getChannelOptions,
}

const { randomUUID } = require("node:crypto")
const {
  AllMiddlewareArgs,
  SlackActionMiddlewareArgs,
  SlackCommandMiddlewareArgs,
  SlackShortcut,
  SlackShortcutMiddlewareArgs,
  SlackViewMiddlewareArgs,
} = require("@slack/bolt")
const { getAIfredAskAnswer, getAIfredAskModal } = require("../utils/blocks/aifredAskBlock")
const { getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAIfredBuiltInPrompt } = require("../utils/langchain/builtinPrompts")
const { AskAIfred, AskAIfredMessageBody } = require("../services/ask.service")
const { dynamoDB } = require("../services/dynamo.service")

/**
 * @param {SlackCommandMiddlewareArgs & AllMiddlewareArgs} command
 */
async function askAIfredCommand({ ack, client, logger, context, command }) {
  await ack()

  const { channel_id: channel, text: prompt, trigger_id } = command
  const targetTS = getCurrentSlackTimestamp()

  if (prompt) {
    await sendEphemeralMessage({ context, client, prompt, channel, logger, targetTS })
    return
  }

  await client.views.open({ trigger_id, view: getAIfredAskModal(true, { channel, targetTS }) })
}

/**
 * @param {SlackShortcutMiddlewareArgs<SlackShortcut> & AllMiddlewareArgs} shortcut
 */
async function askAIfredShortcut({ ack, client, context, shortcut }) {
  await ack()

  const { type, trigger_id } = shortcut
  let view = getAIfredAskModal(false)

  if (type === "message_action") {
    const { channel, message } = shortcut
    const isThreadMessage = message.thread_ts && message.thread_ts !== message.ts
    const threadTS = isThreadMessage ? message.thread_ts : undefined

    const props = { channel: channel.id, messageTS: message.ts, threadTS }
    view = getAIfredAskModal(true, props)
  }

  await client.views.open({ trigger_id, view })
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function askAIfredView({ ack, context, client, logger, view }) {
  await ack()

  const { callback_id, state } = view
  let [channel, targetTS, threadTS] = callback_id.replace("aifred_ask_modal", "").split("_").slice(1)

  const selectedOpt = state.values.options_block?.radio_buttons.selected_option.value
  const textVal = state.values.textarea_block.textarea.value

  const builtInPrompt = selectedOpt && selectedOpt !== "prompt" ? selectedOpt : undefined
  const prompt = !builtInPrompt ? textVal : undefined

  if (!channel) {
    const dm = await client.conversations.open({ users: context.userId })
    channel = dm.channel?.id
    targetTS = getCurrentSlackTimestamp()
    threadTS = undefined
  }

  await sendEphemeralMessage({ context, client, prompt, builtInPrompt, channel, logger, targetTS, threadTS })
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function askAIfredViewOption({ ack, respond, context, action, body }) {
  await ack()

  const { thread_ts } = body.container
  const [option, messageId] = action.value.split("_")

  if (option === "close") {
    await respond({ delete_original: true })
    return
  }

  const tableName = process.env.DYNAMO_SENTIMENT_TABLE_NAME
  const Key = { userId: context.userId, id: messageId }
  const Item = { sentiment: option, updatedAt: new Date().toISOString() }
  const updatedItem = await dynamoDB.updateItem(tableName, Key, Item)

  const text = updatedItem.Attributes?.response || ""
  const blocks = getAIfredAskAnswer(text, messageId, false)
  await respond({ blocks, text, thread_ts, replace_original: true })
}

/**
 *
 * @param {object} context
 * @param {string | undefined} message
 * @param {string} response
 * @param {AskAIfredBuiltInPrompt | "prompt"} type
 * @returns
 */
function getItemInput(context, message, response, type) {
  const { userId, teamId } = context
  const createdAt = new Date().toISOString()

  return { id: randomUUID(), userId, teamId, type, message, response, createdAt }
}

/**
 * @param {AskAIfredMessageBody} message
 * @return {Promise<void>}
 */
async function sendEphemeralMessage({ context, client, prompt, builtInPrompt, channel, logger, targetTS, threadTS }) {
  const { response, lastMessage } = await AskAIfred({ context, client, prompt, builtInPrompt, channel, logger, targetTS, threadTS })

  const message = prompt ?? lastMessage
  const type = prompt && !builtInPrompt ? "prompt" : builtInPrompt
  const tableName = process.env.DYNAMO_SENTIMENT_TABLE_NAME
  const item = getItemInput(context, message, response, type)

  await dynamoDB.putItem(tableName, item)

  const blocks = getAIfredAskAnswer(response, item.id)
  await client.chat.postEphemeral({ channel, thread_ts: threadTS, user: context.userId, blocks, text: response })
}

module.exports = { askAIfredCommand, askAIfredShortcut, askAIfredView, askAIfredViewOption }

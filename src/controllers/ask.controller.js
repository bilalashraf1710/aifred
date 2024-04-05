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
const { AskAIfred } = require("../services/ask.service")
const { dynamoDB } = require("../services/dynamo.service")

/**
 * @param {SlackCommandMiddlewareArgs & AllMiddlewareArgs} command
 */
async function askAIfredCommand({ ack, client, logger, context, command }) {
  await ack()

  const { channel_id: channel, text: prompt, trigger_id } = command
  const targetTS = getCurrentSlackTimestamp()

  if (prompt) {
    const text = await AskAIfred({ context, channel, client, logger, prompt, targetTS })

    const item = getItemInput(context, prompt, text)
    await dynamoDB.putItem("AifredAskSentiments", item)

    const blocks = getAIfredAskAnswer(text, item.id)
    await client.chat.postEphemeral({ channel, user: context.userId, blocks, text })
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

  const text = await AskAIfred({ context, client, prompt, builtInPrompt, channel, logger, targetTS, threadTS })

  const item = getItemInput(context, prompt, text)
  await dynamoDB.putItem("AifredAskSentiments", item)

  const blocks = getAIfredAskAnswer(text, item.id)
  await client.chat.postEphemeral({ channel, thread_ts: threadTS, user: context.userId, blocks, text })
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

  const Key = { userId: context.userId, id: messageId }
  const Item = { sentiment: option, updatedAt: new Date().toISOString() }
  const updatedItem = await dynamoDB.updateItem("AifredAskSentiments", Key, Item)

  const text = updatedItem.Attributes?.response || ""
  const blocks = getAIfredAskAnswer(text, messageId, false)
  await respond({ blocks, text, thread_ts, replace_original: true })
}

function getItemInput(context, message, response) {
  const { userId, teamId } = context
  const id = crypto.randomUUID()
  const createdAt = new Date().toISOString()

  return { id, userId, teamId, message, response, createdAt }
}

module.exports = { askAIfredCommand, askAIfredShortcut, askAIfredView, askAIfredViewOption }

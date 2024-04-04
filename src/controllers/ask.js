const {
  AllMiddlewareArgs,
  SlackCommandMiddlewareArgs,
  SlackShortcut,
  SlackShortcutMiddlewareArgs,
  SlackViewMiddlewareArgs,
  StringIndexed,
} = require("@slack/bolt")
const { AIfredAskModal } = require("../utils/blocks/aifredAskBlocks")
const { getCurrentSlackTimestamp } = require("../utils/slack")
const { AskAIfred } = require("../services/ask")

/**
 * @param {SlackCommandMiddlewareArgs & AllMiddlewareArgs<StringIndex>} command
 */
async function askAIfredCommand({ ack, client, logger, body, context, command }) {
  await ack()

  const { channel_id, text: prompt } = command
  const targetTS = getCurrentSlackTimestamp()

  if (prompt) {
    await AskAIfred({ context, channel: channel_id, client, logger, prompt, targetTS })
    return
  }

  await client.views.open({ trigger_id: command.trigger_id, view: AIfredAskModal })
}

/**
 * @param {SlackShortcutMiddlewareArgs<SlackShortcut> & AllMiddlewareArgs<StringIndexed>} param
 */
async function askAIfredShortcut({ ack, client, body, shortcut }) {
  await ack()

  console.log(body, shortcut)
  await client.views.open({ trigger_id: command.trigger_id, view: AIfredAskModal })
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs<StringIndexed>} command
 */
async function askAIfredView({ ack, context, logger, view }) {
  await ack()

  const values = view.state.values

  const selectedOption = values.options_block.radio_buttons.selected_option.value
  const isPrompt = selectedOption === "prompt"
  const prompt = isPrompt ? values.textarea_block.textarea.value : undefined

  console.log(selectedOption, prompt)

  await AskAIfred({ context, prompt, builtInPrompt: selectedOption, channel: "", logger })
}

module.exports = { askAIfredCommand, askAIfredShortcut, askAIfredView }

const { getAskAnythingBlock, getThinkingModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { getTranslateBlock, getFreeTextBlock, getSelectLanguageModal } = require("../utils/blocks/translateBlocks")
const { invokeAgainstTarget } = require("../services/langChain")
const { reverseOffsetSlackTimestamp, getCurrentSlackTimestamp } = require("../utils/slack")
const { getTranslationResultModal } = require("../utils/blocks/translateBlocks")
const { randomUUID } = require("node:crypto")
const { dynamoDB } = require("../services/dynamo.service")

async function askAlfredAnythingCommand({ ack, client, body }) {
  try {
    await ack()
    let private_metadata = { type: "command" }
    const view = getAskAnythingBlock({ private_metadata: JSON.stringify(private_metadata) })
    await client.views.open({
      trigger_id: body.trigger_id,
      view,
    })
  } catch (e) {
    console.log("Error Occurred in askAlfredAnythingCommand:", e)
  }
}

async function askAlfredAnythingShortcut({ ack, client, body, shortcut }) {
  try {
    await ack()
    let private_metadata = {}

    if (body.type === "message_action") {
      // for a specific message
      private_metadata = { channel: shortcut.channel.id, message: shortcut.message_ts, type: "message", thread: body.message.thread_ts }
    }

    if (body.type === "shortcut") {
      //Global command
      private_metadata = { type: "global" }
    }

    const view = getAskAnythingBlock({ private_metadata: JSON.stringify(private_metadata) })
    await client.views.open({
      trigger_id: shortcut.trigger_id,
      view,
    })
  } catch (e) {
    console.log("Error Occurred in askAlfredAnythingShortcut:", e)
  }
}

async function askAlfredAnythingView({ ack, client, body, view }) {
  try {
    const private_metadata = JSON.parse(view.private_metadata)
    const selectedOption = view.state.values.g58kB.radio_button_select.selected_option.value
    const translateView = getTranslateBlock({
      private_metadata: JSON.stringify(private_metadata),
      type: private_metadata.type,
    })

    await ack({ response_action: "update", view: translateView })
  } catch (e) {
    console.log("Error Occurred in askAlfredAnythingView:", e)
  }
}

async function translateView({ client, view, ack, body }) {
  try {
    const values = view.state.values
    const channel = values.channel_select.channel_select_action.selected_conversation
    const messageContext = values.message_context.message_context_action.selected_option.value
    const private_metadata = JSON.parse(view?.private_metadata)
    private_metadata.channel = channel
    private_metadata.messageContext = messageContext
    await ack({
      response_action: "update",
      view: getSelectLanguageModal({ private_metadata: JSON.stringify(private_metadata) }),
    })
  } catch (e) {
    console.log("Error Occurred in translateView:", e)
  }
}

async function translateFreeTextAction({ ack, client, body }) {
  try {
    await ack()
    const view = getFreeTextBlock()

    await client.views.update({
      view_id: body.view.id,
      hash: body.view.hash,
      view,
    })
  } catch (e) {
    console.log("Error Occurred in translateFreeTextAction:", e)
  }
}

async function translateFreeTextView({ view, ack, body, client }) {
  try {
    await ack()
    const thinkingModal = await client.views.open({ trigger_id: body.trigger_id, view: getThinkingModal() })

    const values = view.state.values
    const text = values.LmfV9?.plain_text_input_action?.value
    const language = values.language_to.language_to_select.selected_option.text.text
    const translation = await invokeAgainstTarget(
      { text: "" },
      [
        {
          user: "I",
          type: "message",
          ts: getCurrentSlackTimestamp(),
          text,
          team: "0",
          thread_ts: getCurrentSlackTimestamp(),
        },
      ],
      "AIfredAsk",
      language
    )
    const newTranslation = translation.split("\n").filter((t) => t.length > 0)

    const elements = newTranslation.map((text) => {
      return {
        type: "rich_text_section",
        elements: [
          {
            type: "text",
            text,
          },
        ],
      }
    })

    private_metadata.response = JSON.stringify(newTranslation)
    await client.views.update({
      view_id: thinkingModal.view.id,
      view: getTranslationResultModal(elements, JSON.stringify(private_metadata)),
    })
  } catch (e) {
    console.log("Error Occurred in translateFreeTextView:", e)
  }
}
async function selectLanguageView({ view, ack, body, client, context }) {
  try {
    await ack()
    const thinkingModal = await client.views.open({ trigger_id: body.trigger_id, view: getThinkingModal() })

    const language = view.state.values.language_to.language_to_select.selected_option.text.text
    const private_metadata = JSON.parse(view.private_metadata)
    private_metadata.language = language

    if (private_metadata.type === "message") {
      const result = await client.conversations.replies({
        token: process.env.SLACK_BOT_TOKEN,
        channel: private_metadata.channel,
        ts: private_metadata.thread,
        inclusive: true,
      })
      const replies =
        private_metadata.messageContext === "message_and_response"
          ? result.messages.filter((reply) => reply.ts >= private_metadata.message)
          : result.messages.filter((reply) => reply.ts === private_metadata.message)

      const translation = await invokeAgainstTarget({ text: "" }, replies, "AIfredAsk", language)
      const newTranslation = translation.split("\n").filter((t) => t.length > 0)

      private_metadata.response = JSON.stringify(newTranslation)
      const elements = newTranslation.map((text) => {
        return {
          type: "rich_text_section",
          elements: [
            {
              type: "text",
              text,
            },
          ],
        }
      })
      await client.views.update({
        view_id: thinkingModal.view.id,
        view: getTranslationResultModal(elements, JSON.stringify(private_metadata)),
      })
    } else {
      if (private_metadata.messageContext === "unread_messages") {
        const result = await client.conversations.info({
          channel: private_metadata.channel,
          token: context.userToken,
        })

        const conversation = await client.conversations.history({
          token: context.userToken,
          channel: private_metadata.channel,
          oldest: result.channel.last_read,
          inclusive: false,
        })
        const promises = conversation.messages.map((m) =>
          client.conversations.replies({
            token: process.env.SLACK_BOT_TOKEN,
            channel: private_metadata.channel,
            ts: m.ts,
          })
        )
        const replies = await Promise.all(promises)
        if (!replies.length) {
          const noUnread = [
            {
              type: "rich_text_section",
              elements: [
                {
                  type: "text",
                  text: "No unread Messages",
                },
              ],
            },
          ]
          private_metadata.response = ""
          await client.views.update({
            view_id: thinkingModal.view.id,
            view: getTranslationResultModal(noUnread, JSON.stringify(private_metadata)),
          })
        } else {
          const messagePromises = replies.map((r) => invokeAgainstTarget({ text: "" }, r.messages, "AIfredAsk", language))
          const translation = await Promise.all(messagePromises)
          const elements = translation.map((text) => {
            return {
              type: "rich_text_section",
              elements: [
                {
                  type: "text",
                  text,
                },
              ],
            }
          })
          private_metadata.response = JSON.stringify(translation)
          await client.views.update({
            view_id: thinkingModal.view.id,
            view: getTranslationResultModal(elements, JSON.stringify(private_metadata)),
          })
        }
      } else if (private_metadata.messageContext === "last_7_days") {
        const ts = reverseOffsetSlackTimestamp(getCurrentSlackTimestamp(), 604800)
        const conversation = await client.conversations.history({
          token: context.userToken,
          channel: private_metadata.channel,
          oldest: ts,
          inclusive: true,
        })

        if (!conversation.messages.length) {
          const noMessages = [
            {
              type: "rich_text_section",
              elements: [
                {
                  type: "text",
                  text: "No Messages in the last 7 days",
                },
              ],
            },
          ]
          private_metadata.response = ""

          await client.views.update({
            view_id: thinkingModal.view.id,
            view: getTranslationResultModal(noMessages, JSON.stringify(private_metadata)),
          })
        } else {
          const translation = await invokeAgainstTarget({ text: "" }, conversation.messages, "AIfredAsk", language)
          const newTranslation = translation.split("\n").filter((t) => t.length > 0)
          const elements = newTranslation.map((text) => {
            return {
              type: "rich_text_section",
              elements: [
                {
                  type: "text",
                  text,
                },
              ],
            }
          })
          private_metadata.response = JSON.stringify(newTranslation)

          await client.views.update({
            view_id: thinkingModal.view.id,
            view: getTranslationResultModal(elements, JSON.stringify(private_metadata)),
          })
        }
      } else if (private_metadata.messageContext === "latest_message") {
        const conversation = await client.conversations.history({
          token: context.userToken,
          channel: private_metadata.channel,
          limit: 5,
          inclusive: true,
        })
        if (!conversation.messages.length) {
          const noMessages = [
            {
              type: "rich_text_section",
              elements: [
                {
                  type: "text",
                  text: "No Latest Messages",
                },
              ],
            },
          ]
          private_metadata.response = ""

          await client.views.update({
            view_id: thinkingModal.view.id,
            view: getTranslationResultModal(noMessages, JSON.stringify(private_metadata)),
          })
        } else {
          const promises = conversation.messages.map((m) =>
            client.conversations.replies({
              token: process.env.SLACK_BOT_TOKEN,
              channel: private_metadata.channel,
              ts: m.ts,
            })
          )
          const replies = await Promise.all(promises)

          const messagePromises = replies.map((r) => invokeAgainstTarget({ text: "" }, r.messages, "AIfredAsk", language))
          const translation = await Promise.all(messagePromises)
          const elements = translation.map((text) => {
            return {
              type: "rich_text_section",
              elements: [
                {
                  type: "text",
                  text,
                },
              ],
            }
          })
          private_metadata.response = JSON.stringify(translation)

          await client.views.update({
            view_id: thinkingModal.view.id,
            view: getTranslationResultModal(elements, JSON.stringify(private_metadata)),
          })
        }
      }
    }
  } catch (e) {
    console.log("Error Occurred in selectLanguageView:", e)
  }
}

async function radioSelectAction({ view, ack }) {
  try {
    await ack()
  } catch (e) {
    console.log("Error Occurred in radioSelectAction:", e)
  }
}

async function thinkingView({ ack }) {
  try {
    await ack()
  } catch (e) {
    console.log("Error Occurred in thinkingView:", e)
  }
}

async function translationResultView({ ack, view, body, context }) {
  try {
    await ack()
    // save the sentiment
    const tableName = process.env.DYNAMO_SENTIMENT_TABLE_NAME
    const private_metadata = JSON.parse(view.private_metadata)
    const item = {
      id: randomUUID(),
      userId: context.userId,
      teamId: context.teamId,
      type: "translate",
      message: private_metadata.thread || getCurrentSlackTimestamp(),
      response: private_metadata.response,
      createdAt: new Date().toISOString(),
      sentiment: view.state.values.feedback_select.feedback_action.selected_option.text.text,
      updatedAt: new Date().toISOString(),
    }
    await dynamoDB.putItem(tableName, item)

     // TODO: Send as Me , Alfred
  } catch (e) {
    console.log("Error Occurred in thinkingView:", e)
  }
}

module.exports = {
  askAlfredAnythingCommand,
  askAlfredAnythingShortcut,
  askAlfredAnythingView,
  translateView,
  translationResultView,
  translateFreeTextAction,
  translateFreeTextView,
  selectLanguageView,
  radioSelectAction,
  thinkingView,
}

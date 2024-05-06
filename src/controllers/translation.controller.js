const { getThinkingModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { getFreeTextBlock, getSelectLanguageModal } = require("../utils/blocks/translateBlocks")
const { invokeAgainstTarget } = require("../services/langChain")
const { reverseOffsetSlackTimestamp, getCurrentSlackTimestamp } = require("../utils/slack")
const { getAskAifredResultModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { AskAnythingType, MessageContext } = require("../utils/enums/askAnything.enum")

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

async function translateFreeTextAction({ ack, client, body, view }) {
  try {
    await ack()

    const private_metadata = JSON.parse(body?.view?.private_metadata || "{}")
    private_metadata.isFreeText = true
    const freeTextView = getFreeTextBlock(JSON.stringify(private_metadata))
    await client.views.update({
      view_id: body.view.id,
      hash: body.view.hash,
      view: freeTextView,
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
          type: AskAnythingType.MESSAGE,
          ts: getCurrentSlackTimestamp(),
          text,
          team: "0",
          thread_ts: getCurrentSlackTimestamp(),
        },
      ],
      "Translate",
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

    const private_metadata = JSON.parse(view?.private_metadata)
    private_metadata.response = JSON.stringify(newTranslation)
    await client.views.update({
      view_id: thinkingModal.view.id,
      view: getAskAifredResultModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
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

    if (private_metadata.type === AskAnythingType.MESSAGE) {
      const result = await client.conversations.replies({
        token: process.env.SLACK_BOT_TOKEN,
        channel: private_metadata.channel,
        ts: private_metadata.thread,
        inclusive: true,
      })
      const replies =
        private_metadata.messageContext === MessageContext.MESSAGE_AND_RESPONSE
          ? result.messages.filter((reply) => reply.ts >= private_metadata.message)
          : result.messages.filter((reply) => reply.ts === private_metadata.message)

      const translation = await invokeAgainstTarget({ text: "" }, replies, "Translate", language)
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
        view: getAskAifredResultModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
      })
    } else {
      if (private_metadata.messageContext === MessageContext.UNREAD_MESSAGES) {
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
          private_metadata.response = "No unread Messages"
          await client.views.update({
            view_id: thinkingModal.view.id,
            view: getAskAifredResultModal(noUnread, JSON.stringify(private_metadata), private_metadata.selectedOption),
          })
        } else {
          const messagePromises = replies.map((r) => invokeAgainstTarget({ text: "" }, r.messages, "Translate", language))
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
            view: getAskAifredResultModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
          })
        }
      } else if (private_metadata.messageContext === MessageContext.LAST_7_DAYS) {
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
          private_metadata.response = "No Messages in the last 7 days"

          await client.views.update({
            view_id: thinkingModal.view.id,
            view: getAskAifredResultModal(noMessages, JSON.stringify(private_metadata), private_metadata.selectedOption),
          })
        } else {
          const promises = conversation.messages.map((message) => invokeAgainstTarget({ text: "" }, [message], "Translate", language))
          const newTranslation = await Promise.all(promises)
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
            view: getAskAifredResultModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
          })
        }
      } else if (private_metadata.messageContext === MessageContext.LATEST_MESSAGES) {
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
          private_metadata.response = "No Latest Messages"

          await client.views.update({
            view_id: thinkingModal.view.id,
            view: getAskAifredResultModal(noMessages, JSON.stringify(private_metadata), private_metadata.selectedOption),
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
          const aiPromises = []
          replies.forEach((reply) => {
            reply.messages.forEach((message) => {
              const promise = invokeAgainstTarget({ text: "" }, [message], "Translate", language)
              aiPromises.push(promise)
            })
          })
          const translation = await Promise.all(aiPromises)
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
            view: getAskAifredResultModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
          })
        }
      }
    }
  } catch (e) {
    console.log("Error Occurred in selectLanguageView:", e)
  }
}

module.exports = {
  translateView,
  translateFreeTextAction,
  translateFreeTextView,
  selectLanguageView,
  MessageContext,
}

const { getThinkingModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { getFreeTextBlock, getSelectLanguageModal } = require("../utils/blocks/translateBlocks")
const { invokeAgainstTarget } = require("../services/langChain")
const { reverseOffsetSlackTimestamp, getCurrentSlackTimestamp } = require("../utils/slack")
const { getAskAifredResultModal, getAskAifredAnswerModal } = require("../utils/blocks/askAifredAnythingBlocks")
const { AskAnythingType, MessageContext } = require("../utils/enums/askAnything.enum")
const { dynamoDB } = require("../services/dynamo.service")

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
    const thinkingView = getThinkingModal()
    await ack({ response_action: "update", view: thinkingView })

    const values = view.state.values
    const text = values.nq6xx?.plain_text_input_action?.value
    const language = values.language_to.language_to_select.selected_option.text.text
    const ts = getCurrentSlackTimestamp()
    const private_metadata = JSON.parse(view?.private_metadata)
    private_metadata.response = ts
    const translation = await invokeAgainstTarget(
      { text: "" },
      [
        {
          user: "User",
          type: AskAnythingType.MESSAGE,
          ts,
          text,
          team: "0",
          thread_ts: getCurrentSlackTimestamp(),
        },
      ],
      "Translate",
      language
    )
    const newTranslation = translation.split("\n").filter((t) => t.length > 0)

    const innerElement = newTranslation.map((text) => {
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
    const elements = [
      {
        type: "rich_text_list",
        elements: innerElement,
        style: "bullet",
        indent: 0,
        border: 1,
      },
    ]

    await dynamoDB.putItem("Responses-dev", {
      ts,
      userId: body.user.id,
      response: JSON.stringify(elements),
    })
    const yours = getAskAifredAnswerModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption)
    await client.views.update({
      external_id: thinkingView.external_id,
      view: yours,
    })
  } catch (e) {
    console.log("Error Occurred in translateFreeTextView:", e)
  }
}

const getTranslations = async (replies, language) => {
  const promises = replies.map((reply) => invokeAgainstTarget({ text: "" }, [reply], "Translate", language))
  return Promise.all(promises)
}

const getOuterElement = (user_id, text) => {
  return [
    {
      type: "rich_text_section",
      elements: [
        {
          type: "user",
          user_id,
        },
        {
          type: "text",
          text: ` - ${text}\n`,
        },
      ],
    },
  ]
}

const getInnerElements = (replies, answer) => {
  let innerElement = []
  for (let i = 1; i < replies.length; i++) {
    innerElement.push({
      type: "rich_text_section",
      elements: [
        {
          type: "user",
          user_id: replies[i].user,
        },
        {
          type: "text",
          text: ` - ${answer[i]}\n`,
        },
      ],
    })
  }
  return innerElement
}

const createElement = (elements, border = 0) => {
  return {
    type: "rich_text_list",
    elements,
    style: "bullet",
    indent: 0,
    border,
  }
}

const getElement = (outerElement, innerElement) => {
  const elements = []
  if (outerElement.length) elements.push(createElement(outerElement, 1))
  if (innerElement.length) elements.push(createElement(innerElement))

  return elements
}

const handleZeroMessages = async (message, userId) => {
  const noMessages = [
    {
      type: "rich_text_section",
      elements: [
        {
          type: "text",
          text: message,
        },
      ],
    },
  ]
  const ts = getCurrentSlackTimestamp()
  private_metadata.response = ts
  await dynamoDB.putItem("Responses-dev", {
    ts,
    userId,
    response: JSON.stringify(noMessages),
  })
}

async function selectLanguageView({ view, ack, body, client, context }) {
  try {
    const thinkingView = getThinkingModal()
    await ack({ response_action: "update", view: thinkingView })

    const language = view.state.values.language_to.language_to_select.selected_option.text.text
    const private_metadata = JSON.parse(view.private_metadata)
    private_metadata.language = language

    if (private_metadata.type === AskAnythingType.MESSAGE) {
      //Shortcut
      const result = await client.conversations.replies({
        token: context.userToken,
        channel: private_metadata.channel,
        ts: private_metadata.thread,
        inclusive: true,
      })

      const replies =
        private_metadata.messageContext === MessageContext.MESSAGE_AND_RESPONSE
          ? result.messages.filter((reply) => reply.ts >= private_metadata.message)
          : result.messages.filter((reply) => reply.ts === private_metadata.message)

      const answer = await getTranslations(replies, language)
      const outerElement = getOuterElement(replies[0].user, answer[0])

      const innerElement = getInnerElements(replies, answer)

      const elements = getElement(outerElement, innerElement)

      const ts = getCurrentSlackTimestamp()
      private_metadata.response = ts
      await dynamoDB.putItem("Responses-dev", {
        ts,
        userId: body.user.id,
        response: JSON.stringify(elements),
      })

      const resultView = getAskAifredAnswerModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption)
      await client.views.update({
        external_id: thinkingView.external_id,
        view: resultView,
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
        if (!conversation.messages.length) {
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
          const ts = getCurrentSlackTimestamp()
          private_metadata.response = ts
          await dynamoDB.putItem("Responses-dev", {
            ts,
            userId: body.user.id,
            response: JSON.stringify(noUnread),
          })
          await client.views.update({
            external_id: thinkingView.external_id,
            view: getAskAifredResultModal(noUnread, JSON.stringify(private_metadata), private_metadata.selectedOption),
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
          const promisesArray = replies.map((reply) =>
            reply.messages.map((message) => invokeAgainstTarget({ text: "" }, [message], "Translate", language))
          )
          let count = -1
          const elements = []
          for (const arr of promisesArray) {
            count++
            const translations = await Promise.all(arr)
            const outerElement = [
              {
                type: "rich_text_section",
                elements: [
                  {
                    type: "user",
                    user_id: replies[count].messages[0].user,
                  },
                  {
                    type: "text",
                    text: ` - ${translations[0]}\n`,
                  },
                ],
              },
            ]
            let innerElement = []
            for (let i = 1; i < translations.length; i++) {
              innerElement.push({
                type: "rich_text_section",
                elements: [
                  {
                    type: "user",
                    user_id: replies[count].messages[i].user,
                  },
                  {
                    type: "text",
                    text: ` - ${translations[i]}\n`,
                  },
                ],
              })
            }
            elements.push(
              {
                type: "rich_text_list",
                elements: outerElement,
                style: "bullet",
                indent: 0,
                border: 1,
              },
              {
                type: "rich_text_list",
                elements: innerElement,
                style: "bullet",
                indent: 1,
              }
            )
          }
          const ts = getCurrentSlackTimestamp()
          private_metadata.response = ts
          await dynamoDB.putItem("Responses-dev", {
            ts,
            userId: body.user.id,
            response: JSON.stringify(elements),
          })
          await client.views.update({
            external_id: thinkingView.external_id,
            view: getAskAifredAnswerModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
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
          //   const noMessages = [
          //     {
          //       type: "rich_text_section",
          //       elements: [
          //         {
          //           type: "text",
          //           text: "No Messages in the last 7 days",
          //         },
          //       ],
          //     },
          //   ]
          //   const ts = getCurrentSlackTimestamp()
          //   private_metadata.response = ts
          //   await dynamoDB.putItem("Responses-dev", {
          //     ts,
          //     userId: body.user.id,
          //     response: JSON.stringify(noMessages),
          //   })
          handleZeroMessages("No Messages in the last 7 days", body.user.id)
          await client.views.update({
            external_id: thinkingView.external_id,
            view: getAskAifredResultModal(noMessages, JSON.stringify(private_metadata), private_metadata.selectedOption),
          })
        } else {
          const promises = conversation.messages.map((message) => invokeAgainstTarget({ text: "" }, [message], "Translate", language))
          const newTranslation = await Promise.all(promises)
          let count = -1
          const elements = newTranslation.map((text) => {
            count++
            return {
              type: "rich_text_section",
              elements: [
                {
                  type: "user",
                  user_id: conversation.messages[count].user,
                },
                {
                  type: "text",
                  text: ` - ${text}`,
                },
              ],
            }
          })
          const ts = getCurrentSlackTimestamp()
          private_metadata.response = ts
          await dynamoDB.putItem("Responses-dev", {
            ts,
            userId: body.user.id,
            response: JSON.stringify(elements),
          })
          await client.views.update({
            external_id: thinkingView.external_id,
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
          const ts = getCurrentSlackTimestamp()
          private_metadata.response = ts
          await dynamoDB.putItem("Responses-dev", {
            ts,
            userId: body.user.id,
            response: JSON.stringify(noMessages),
          })
          await client.views.update({
            external_id: thinkingView.external_id,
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
          const promisesArray = replies.map((reply) =>
            reply.messages.map((message) => invokeAgainstTarget({ text: "" }, [message], "Translate", language))
          )

          let count = -1
          const elements = []
          for (const arr of promisesArray) {
            count++
            const translations = await Promise.all(arr)
            const outerElement = [
              {
                type: "rich_text_section",
                elements: [
                  {
                    type: "user",
                    user_id: replies[count].messages[0].user,
                  },
                  {
                    type: "text",
                    text: ` - ${translations[0]}\n`,
                  },
                ],
              },
            ]
            let innerElement = []
            for (let i = 1; i < translations.length; i++) {
              innerElement.push({
                type: "rich_text_section",
                elements: [
                  {
                    type: "user",
                    user_id: replies[count].messages[i].user,
                  },
                  {
                    type: "text",
                    text: ` - ${translations[i]}\n`,
                  },
                ],
              })
            }
            elements.push(
              {
                type: "rich_text_list",
                elements: outerElement,
                style: "bullet",
                indent: 0,
                border: 1,
              },
              {
                type: "rich_text_list",
                elements: innerElement,
                style: "bullet",
                indent: 1,
              }
            )
          }
          const ts = getCurrentSlackTimestamp()
          private_metadata.response = ts
          await dynamoDB.putItem("Responses-dev", {
            ts,
            userId: body.user.id,
            response: JSON.stringify(elements),
          })
          await client.views.update({
            external_id: thinkingView.external_id,
            view: getAskAifredAnswerModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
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

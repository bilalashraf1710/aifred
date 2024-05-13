const { MessageContext } = require("../utils/enums/askAnything.enum")

const getThreadReplies = async ({ client, token, private_metadata }) => {
  const result = await client.conversations.replies({
    token,
    channel: private_metadata.channel,
    ts: private_metadata.thread,
    inclusive: true,
  })

  return private_metadata.messageContext === MessageContext.MESSAGE_AND_RESPONSE
    ? result.messages.filter((reply) => reply.ts >= private_metadata.message)
    : result.messages.filter((reply) => reply.ts === private_metadata.message)
}

const getAllThreads = async ({ conversation, client, channel }) => {
  const promises = conversation.messages.map((message) =>
    client.conversations.replies({
      token: process.env.SLACK_BOT_TOKEN,
      channel,
      ts: message.ts,
    })
  )
  return Promise.all(promises)
}

module.exports = { getThreadReplies, getAllThreads }

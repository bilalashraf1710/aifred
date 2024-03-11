const {
  SQSClient,
  DeleteMessageCommand,
  DeleteMessageCommandOutput,
  SendMessageCommand,
  SendMessageCommandOutput,
} = require("@aws-sdk/client-sqs")
const { MessageType } = require("../worker/worker")

const isOffline = process.env.IS_OFFLINE === "true"
const options = isOffline
  ? {
      credentials: {
        accessKeyId: "doesnt_matter",
        secretAccessKey: "doesnt_matter",
      },
      endpoint: "http://localhost:9324",
    }
  : {}
const QUEUE_URL = isOffline ? "http://localhost:9324/000000000000/queue" : process.env.QUEUE_URL

const client = new SQSClient(options)

/**
 * @description Sends a message through SQS queue
 * @param {string} QueueUrl
 * @param {string} MessageBody
 * @param {MessageType} MessageType
 * @returns {SendMessageCommandOutput}
 */
async function sendMessage(QueueUrl = "", MessageBody = "", MessageType = "") {
  const sendParams = {
    QueueUrl,
    MessageBody,
    MessageAttributes: {
      MessageType: {
        StringValue: MessageType,
        DataType: "String",
      },
    },
  }
  return await client.send(new SendMessageCommand(sendParams))
}

/**
 * @description Deletes a message on an SQS queue
 * @param {string} QueueUrl
 * @param {string} ReceiptHandle
 * @returns {DeleteMessageCommandOutput}
 */
async function deleteMessage(QueueUrl = "", ReceiptHandle = "") {
  const deleteParams = {
    QueueUrl,
    ReceiptHandle,
  }
  return await client.send(new DeleteMessageCommand(deleteParams))
}

module.exports = { QUEUE_URL, sendMessage, deleteMessage }

const {
  SQSClient,
  DeleteMessageCommand,
  DeleteMessageCommandOutput,
  SendMessageCommand,
  SendMessageCommandOutput,
} = require("@aws-sdk/client-sqs")

const client = new SQSClient({})

/**
 * @description Sends a message through SQS queue
 * @param {string} QueueUrl
 * @param {string} MessageBody
 * @param {string} MessageType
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

module.exports = { sendMessage, deleteMessage }

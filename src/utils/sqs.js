const { SQSClient, DeleteMessageCommand } = require("@aws-sdk/client-sqs")

const client = new SQSClient({})

async function deleteMessage(QueueUrl = "", ReceiptHandle = "") {
  const deleteParams = {
    QueueUrl,
    ReceiptHandle,
  }
  return client.send(new DeleteMessageCommand(deleteParams))
}

module.exports = { deleteMessage }
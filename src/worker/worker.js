const { putCommand } = require("../utils/dynamo")
const { deleteMessage } = require("../utils/sqs")
const { v4: uuidv4 } = require("uuid")

async function worker(event) {
  console.log("Worker handler")
  console.log(JSON.stringify(event, null, 4))
  for (const record of event.Records) {
    const message = record.body
    console.log("message detected", message)

    // todo prima di processare l'evento, controllo la tabella SQSMessageReceipt per capire se ho gia processato
    // query secca per id, se lo trovo skippo e cancello il messaggio dalla coda altrimenti continuo

    const item = {
      "id": uuidv4(),
      "Message": message,
      "MessageId": record.messageId,
      "CreatedAt": new Date().toISOString(),
    }
    await Promise.all([
      putCommand(process.env.DYNAMO_TABLE_NAME, item),
      deleteMessage(process.env.OFFERS_QUEUE_URL, record.receiptHandle),
    ])
    console.log("Saved to DB.")
  }

  // if exit with success automatically delete the queue message else the queue message is sent to dql queue
  return true
}

module.exports = { worker }
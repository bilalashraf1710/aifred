const { AskAIfred } = require("../services/ask")

async function worker(event) {
  console.log("Worker handler")
  for (const record of event.Records) {
    /**
     * @type {MessageType}
     */
    const messageType = record.messageAttributes.MessageType.stringValue
    const message = record.body
    console.log("message detected", messageType, message)
    switch (messageType) {
      case "AskAIFred":
        await AskAIfred(message)
        break
      default:
        throw new Error(`Unsupported message type: ${messageType}.`)
    }
  }

  // if exit with success automatically delete the queue message else the queue message is sent to dql queue
  return true
}

/**
 * @description "Enum" containing supported SQS message types for this worker
 */
const MessageTypes = Object.freeze({
  AskAIFred: "AskAIfred",
  ChatWithAIFred: "ChatWithAIFred",
})

/**
 * @typedef {keyof MessageTypes} MessageType
 */

/**
 * @type {MessageType}
 */
let MessageType

module.exports = { worker, MessageType }

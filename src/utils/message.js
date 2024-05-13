const crypto = require("crypto")

const randomMessages = [
  "Tuning up the super brain's neurons for deep pondering... :thinking_face:",
  "Feeding the knowledge hamsters to power our thought engine... :hamster:",
  "Polishing idea bulbs for brighter insights... :bulb:",
  "Consulting the wisdom archives for ancient know-how... :books:",
  "Engaging hyper-thought mode for brain-tickling insights... :rocket:",
]

/**
 * @description gets a random waiting message
 * @returns {String}
 */
function getRandomWaitingMessage() {
  const randNum = crypto.randomInt(1, 5)
  return randomMessages[randNum]
}

/**
 * @description "Enum" containing supported SQS message types for this worker
 */
const MessageTypes = Object.freeze({
  AIfredAsk: "AIfredAsk",
  AIfredChat: "AIfredChat",
  Translate: "Translate",
  AskInAskAnything: "AskInAskAnything",
})

/**
 * @typedef {keyof MessageTypes} MessageType
 */

/**
 * @type {MessageType}
 */
let MessageType

module.exports = { getRandomWaitingMessage, MessageType }

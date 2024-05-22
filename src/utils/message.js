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

const sentimentResponses = {
  "": "Thanks for using me",
  awesome: "Wow, thanks so much! I’m thrilled to hear you found my assistance awesome! 😄",
  good: "Thank you! I am glad to hear I was able to help well. Your feedback helps me keep improving!",
  okay: "Thanks for letting me know! I am here to improve, so I appreciate your honesty.",
  poor: "I appreciate your feedback. I am sorry to hear I did not meet your expectations and will work on doing better.",
  unhelpful: "Thank you for your honesty. I will use your feedback to learn and improve. Let’s get it right next time!",
}

/**
 * @description "Enum" containing supported SQS message types for this worker
 */
const MessageTypes = Object.freeze({
  AIfredAsk: "AIfredAsk",
  AIfredChat: "AIfredChat",
  Translate: "Translate",
  AskInAskAnything: "AskInAskAnything",
  CustomActions: "CustomActions",
  SummaryTLDR: "SummaryTLDR",
  SummaryPoints: "SummaryPoints",
  SummaryStory: "SummaryStory",
})

/**
 * @typedef {keyof MessageTypes} MessageType
 */

/**
 * @type {MessageType}
 */
let MessageType

module.exports = { getRandomWaitingMessage, sentimentResponses, MessageType }

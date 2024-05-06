class SentimentKey {
  /** @type {string} */
  userId

  /** @type {string} */
  id
}

class SentimentInput {
  /** @type {string} */
  userId

  /** @type {string} */
  teamId

  /** @type {string} */
  type

  /** @type {string} */
  message

  /** @type {string} */
  response

  /** @type {string} */
  sentiment
}

class SentimentOutput {
  /** @type {string} */
  userId

  /** @type {string} */
  teamId

  /** @type {string} */
  type

  /** @type {string} */
  message

  /** @type {string} */
  response

  /** @type {string} */
  sentiment

  /** @type {string} */
  id

  /** @type {string} */
  createdAt

  /** @type {string} */
  updatedAt
}

module.exports = { SentimentInput, SentimentKey, SentimentOutput }

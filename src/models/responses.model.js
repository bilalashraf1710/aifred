class ResponsesKey {
  /** @type {string} */
  userId

  /** @type {string} */
  ts
}

class ResponsesInput {
  /** @type {string} */
  userId

  /** @type {string} */
  ts

  /** @type {string} */
  response
}

class ResponsesOutput {
  /** @type {string} */
  userId

  /** @type {string} */
  ts

  /** @type {string} */
  response
}

module.exports = { ResponsesKey, ResponsesOutput, ResponsesInput }

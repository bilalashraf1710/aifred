class Action {
  /** @type {string} */
  id

  /** @type {string} */
  userId

  /** @type {string} */
  name

  /** @type {string} */
  description

  /** @type {string} */
  prompt

  /** @type {string} ISO Date */
  createdAt
}

class ActionKey {
  /** @type {string} */
  id

  /** @type {string} */
  userId
}

class ActionInput {
  /** @type {string} */
  userId

  /** @type {string} */
  name

  /** @type {string} */
  description

  /** @type {string} */
  prompt
}

module.exports = { Action, ActionInput, ActionKey }

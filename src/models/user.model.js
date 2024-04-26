class User {
  /**
   * @description slackId
   * @type {string}
   */
  id

  /** @type {string} */
  stripeId

  /** @type {string} */
  email

  /** @type {string} */
  name

  /** @type {string | undefined} */
  teamId

  /** @type {string | enterpriseId} */
  enterpriseId

  /** @type {string} */
  createdAt
}

class UserKey {
  /**
   * @description slackId
   * @type {string}
   */
  id
}

class UserInput {
  /** @type {string} */
  id

  /** @type {string} */
  email

  /** @type {string} */
  name

  /** @type {string | undefined} */
  teamId

  /** @type {string | enterpriseId} */
  enterpriseId
}

module.exports = { User, UserInput, UserKey }

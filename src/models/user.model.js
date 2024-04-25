class User {
  /**
   * @description slackId
   * @type {string}
   */
  id

  /**
   * @type {string}
   */
  stripeId

  /**
   * @type {string}
   */
  email

  /**
   * @type {string}
   */
  name

  /**
   * @type {string | undefined}
   */
  teamId

  /**
   * @type {string | enterpriseId}
   */
  enterpriseId

  /**
   * @type {string}
   */
  createdAt
}

class UserKey {
  /**
   * @description slackId
   * @type {string}
   */
  id
}

module.exports = { User, UserKey }

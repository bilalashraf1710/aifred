/**
 * @description "Enum" containing Plan Status.
 */
const PlanStatus = Object.freeze({
  TRIAL: "TRIAL",
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
})

class Plan {
  /**
   * @description slackId
   * @type {string}
   */
  slackId

  /**
   * @type {string}
   */
  subscriptionId

  /**
   * @type {keyof PlanStatus}
   */
  status

  /**
   * @type {string}
   */
  interactionsLeft

  /**
   * @type {string}
   */
  interactions

  /**
   * @type {string} ISO Date
   */
  startDate

  /**
   * @type {string} ISO Date
   */
  endDate

  /**
   * @type {string} ISO Date
   */
  createdAt
}

class PlanKey {
  /**
   * @type {string}
   */
  slackId

  /**
   * @type {string}
   */
  subscriptionId
}

module.exports = { Plan, PlanKey, PlanStatus }

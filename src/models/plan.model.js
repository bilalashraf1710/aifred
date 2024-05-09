/**
 * @description "Enum" containing Plan Status.
 */
const PlanStatus = Object.freeze({
  TRIALING: "TRIALING",
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
})

/**
 * @description "Enum" containing Plan Names.
 */
const PlanNames = Object.freeze({
  STARTER: "STARTER",
  PROFESSIONAL: "PROFESSIONAL",
  ENTERPRISE: "ENTERPRISE",
})

class Plan {
  /**
   * @description slackId
   * @type {string}
   */
  userId

  /**
   * @type {string}
   */
  subscriptionId

  /**
   * @type {keyof PlanStatus}
   */
  status

  /**
   * @type {keyof PlanNames}
   */
  name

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
  userId

  /**
   * @type {string}
   */
  subscriptionId
}

module.exports = { Plan, PlanKey, PlanStatus }

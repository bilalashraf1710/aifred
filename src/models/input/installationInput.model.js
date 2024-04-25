const { Installation } = require("@slack/bolt")

const InstallationEntityType = Object.freeze({
  ORG: "ORG",
  TEAM: "TEAM",
})

/**
 * @typedef {object} InstallationData
 * @property {string} name
 */

class InstallationInput {
  /**
   * @type {keyof InstallationEntityType}
   */
  entityType

  /**
   * @type {string}
   */
  id

  /**
   * @type {InstallationData | undefined }
   */
  orgData

  /**
   * @type {InstallationData | undefined}
   */
  teamData

  /**
   * @type {Installation}
   */
  installation
}

module.exports = { InstallationEntityType, InstallationInput }

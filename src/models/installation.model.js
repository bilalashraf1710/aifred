const { Installation } = require("@slack/bolt")

class InstallationKey {
  /** @type {string} */
  entityKey

  /** @type {string} */
  id
}

const InstallationEntityType = Object.freeze({
  ORG: "ORG",
  TEAM: "TEAM",
})

/**
 * @typedef {object} InstallationData
 * @property {string} name
 */

class InstallationInput {
  /** @type {keyof InstallationEntityType} */
  entityType

  /** @type {string} */
  id

  /** @type {InstallationData | undefined } */
  orgData

  /** @type {InstallationData | undefined} */
  teamData

  /** @type {Installation} */
  installationData
}

module.exports = { InstallationInput, InstallationEntityType, InstallationKey }

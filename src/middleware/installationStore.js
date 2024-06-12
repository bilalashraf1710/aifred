const { Installation, InstallationStore, InstallationQuery } = require("@slack/oauth")
const { Logger } = require("@slack/bolt")
const { installationRepository } = require("../repositories/installation.repository")
const SentryService = require("../services/sentry.service")
const Mixpanel = require("../services/mixpanel.service")

/**
 * @description Slack Bolt-compatible installation store backed by DynamoDB.
 * @implements {InstallationStore}
 */
class DynamoDBInstallationStore {
  /**
   * @description Stores a new installation in DynamoDB - either as ORG or TEAM entity type
   * @param {Installation} installation
   * @param {Logger?} logger
   * @returns {Promise<void>}
   */
  async storeInstallation(installation, logger) {
    try {
      const isEnterpriseInstall = installation.isEnterpriseInstall && installation.enterprise !== undefined

      const entityType = isEnterpriseInstall ? "ORG" : "TEAM"
      const dataType = isEnterpriseInstall ? "orgData" : "teamData"
      const installType = isEnterpriseInstall ? installation.enterprise : installation.team

      if (!installType) throw new Error("Failed saving installation data to installationStore")

      logger?.info(`Storing new ${isEnterpriseInstall ? "enterprise" : "team"} installation data for ${installType.id}`)
      SentryService.captureEventWrapper({
        message: `Storing new ${isEnterpriseInstall ? "enterprise" : "team"} installation data for ${installType.id}`,
        section: "installation installation data",
        userId: installType.id,
      })
      Mixpanel.track("installation installation data", {
        message: `Storing new ${isEnterpriseInstall ? "enterprise" : "team"} installation data for ${installType.id}`,
      })

      return await installationRepository.put({
        entityType,
        id: installType.id,
        [dataType]: { name: installType.name },
        installationData: installation,
      })
    } catch (e) {
      logger?.warn("DynamoDBInstallationStore - Error in storing installation data: ", e)
      Mixpanel.track("Error", { message: `DynamoDBInstallationStore - Error in storing installation data: ${e}` })
      SentryService.captureException("DynamoDBInstallationStore - Error in storing installation data:", e)

      throw e
    }
  }

  /**
   * @description Fetches installation details from DynamoDB - either ORG or TEAM entity type
   * @param {InstallationQuery<boolean>} installationQuery
   * @param {Logger?} logger
   * @returns {Promise<Installation>}
   */
  async fetchInstallation(installationQuery, logger) {
    try {
      const isEnterpriseInstall = installationQuery.isEnterpriseInstall && installationQuery.enterpriseId !== undefined
      const installationType = isEnterpriseInstall ? "enterprise" : "team"

      const entityType = isEnterpriseInstall ? "ORG" : "TEAM"
      const id = isEnterpriseInstall ? installationQuery.enterpriseId : installationQuery.teamId

      if (!id) throw new Error("Failed fetching installation")

      logger?.info(`Fetching ${installationType} installation data for ${id}`)

      SentryService.captureEventWrapper({
        message: `Fetching ${installationType} installation data for ${id}`,
        section: "Fetching installation data",
        userId: id,
      })
      Mixpanel.track("Fetching installation data", { message: `Fetching ${installationType} installation data for ${id}` })

      const items = await installationRepository.query({ entityType, id })

      if (!items.length) {
        throw new Error(`Installation not found for ${installationType} ${id}`)
      }
      return items[0].installationData
    } catch (e) {
      logger?.info("DynamoDBInstallationStore - Error in fetching installation data: ", e)
      Mixpanel.track("Error", { message: `DynamoDBInstallationStore - Error in fetching installation data: ${e}` })
      SentryService.captureException("DynamoDBInstallationStore - Error in fetching installation data:", e)

      throw e
    }
  }

  /**
   * @description Deletes existing installation from DynamoDB - either ORG or TEAM entity type
   * @param {InstallationQuery<boolean>} installationQuery
   * @param {Logger?} logger
   * @returns {Promise<void>}
   */
  async deleteInstallation(installationQuery, logger) {
    try {
      const isEnterpriseInstall = installationQuery.isEnterpriseInstall && installationQuery.enterpriseId !== undefined

      const entityType = isEnterpriseInstall ? "ORG" : "TEAM"
      const id = isEnterpriseInstall ? installationQuery.enterpriseId : installationQuery.teamId

      if (!id) throw new Error("Failed deleting installation")

      logger?.info(`Deleting ${isEnterpriseInstall ? "enterprise" : "team"} installation data for ${id}`)
      SentryService.captureEventWrapper({
        message: `Deleting ${isEnterpriseInstall ? "enterprise" : "team"} installation data for ${id}`,
        section: "Deleting installation data",
        userId: id,
      })
      Mixpanel.track("Deleting installation data", {
        message: `Deleting ${isEnterpriseInstall ? "enterprise" : "team"} installation data for ${id}`,
      })

      return await installationRepository.delete({ entityType, id })
    } catch (e) {
      logger?.warn("DynamoDBInstallationStore - Error in deleting installation data: ", e)
      Mixpanel.track("Error", { message: `DynamoDBInstallationStore - Error in deleting installation data: ${e}` })
      SentryService.captureException("DynamoDBInstallationStore - Error in deleting installation data:", e)

      throw e
    }
  }
}

module.exports = { DynamoDBInstallationStore }

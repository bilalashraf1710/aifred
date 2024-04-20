const { Installation, InstallationStore, InstallationQuery } = require("@slack/oauth")
const { Logger } = require("@slack/bolt")
const { dynamoDB } = require("../services/dynamo.service")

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
      return await dynamoDB.putItem(process.env.DYNAMO_TABLE_NAME, {
        entityType,
        id: installType.id,
        [dataType]: { name: installType.name },
        installationData: installation,
      })
    } catch (error) {
      logger?.warn("DynamoDBInstallationStore - Error in storing installation data: ", error)
      throw error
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
      const items = await dynamoDB.query(process.env.DYNAMO_TABLE_NAME, { entityType, id })

      if (!items.Count) {
        throw new Error(`Installation not found for ${installationType} ${id}`)
      }
      return items.Items[0].installationData
    } catch (error) {
      logger?.info("DynamoDBInstallationStore - Error in fetching installation data:: ", error)
      throw error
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
      return await dynamoDB.deleteItem(process.env.DYNAMO_TABLE_NAME, { entityType, id })
    } catch (error) {
      logger?.warn("DynamoDBInstallationStore - Error in deleting installation data:: ", error)
      throw error
    }
  }
}

module.exports = { DynamoDBInstallationStore }

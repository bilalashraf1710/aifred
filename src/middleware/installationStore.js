const { Installation, InstallationStore, InstallationQuery } = require("@slack/oauth")
const { Logger } = require("@slack/bolt")
const { installationRepository } = require("../repositories/installation.repository")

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
      await installationRepository.put({
        entityType,
        id: installType.id,
        userId: installation.user.id,
        [dataType]: { name: installType.name },
        installationData: installation,
        createdAt: new Date().toISOString(),
      })
      return await installationRepository.put({
        entityType,
        id: installType.id,
        userId: installation.bot.userId,
        [dataType]: { name: installType.name },
        installationData: installation,
        createdAt: new Date().toISOString(),
      })
    } catch (error) {
      logger?.warn("DynamoDBInstallationStore - Error in storing installation data: ", error)
      throw error
    }
  }

  /**
   * @description Fetches installation details from DynamoDB - either ORG or TEAM entity type
   * @param {string} id
   * @param {Logger?} logger
   * @returns {Promise<Installation>}
   */
  async fetchTeamInstallation(id, logger) {
    try {
      const items = await installationRepository.query({ id })
      if (!items.length) {
        throw new Error(`Installation not found for ${installationType} in the team ${id}`)
      }
      logger?.info(`Installation not found for user in the team ${id}`)
      return items[0].installationData
    } catch (error) {
      logger?.info("DynamoDBInstallationStore - Error in fetching installation data:: ", error)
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

      // const entityType = isEnterpriseInstall ? "ORG" : "TEAM"
      const id = isEnterpriseInstall ? installationQuery.enterpriseId : installationQuery.teamId

      if (!id) throw new Error("Failed fetching installation")
      const { userId } = installationQuery
      if (!userId) {
        logger?.info(`Failed fetching user ${userId}`)
        const data = await this.fetchTeamInstallation(id, logger)
        return data
      }

      logger?.info(`Fetching ${installationType} installation data for team ${id} and user ${userId}`)
      const items = await installationRepository.query({ id, userId })
      if (!items.length) {
        const data = await this.fetchTeamInstallation(id, logger)
        return data
      }
      return items[0].installationData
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
  async deleteInstallation(id, userId, logger) {
    try {
      // const isEnterpriseInstall = installationQuery.isEnterpriseInstall && installationQuery.enterpriseId !== undefined

      // // const entityType = isEnterpriseInstall ? "ORG" : "TEAM"
      // const id = isEnterpriseInstall ? installationQuery.enterpriseId : installationQuery.teamId

      if (!id) throw new Error("Failed deleting installation")

      logger?.info(`Deleting installation data for ${id}`)
      return await installationRepository.delete({ id, userId })
    } catch (error) {
      logger?.warn("DynamoDBInstallationStore - Error in deleting installation data:: ", error)
      throw error
    }
  }
}

module.exports = { DynamoDBInstallationStore }

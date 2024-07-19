const { Installation, InstallationStore, InstallationQuery } = require("@slack/oauth")
const { installationRepository } = require("../repositories/installation.repository")
const { customLogger } = require("../services/customLogger.service")

/**
 * @description Slack Bolt-compatible installation store backed by DynamoDB.
 * @implements {InstallationStore}
 */
class DynamoDBInstallationStore {
  /**
   * @description Stores a new installation in DynamoDB - either as ORG or TEAM entity type
   * @param {Installation} installation
   * @returns {Promise<void>}
   */
  async storeInstallation(installation) {
    try {
      const isEnterpriseInstall = installation.isEnterpriseInstall && installation.enterprise !== undefined

      const entityType = isEnterpriseInstall ? "ORG" : "TEAM"
      const dataType = isEnterpriseInstall ? "orgData" : "teamData"
      const installType = isEnterpriseInstall ? installation.enterprise : installation.team

      if (!installType) {
        customLogger.warn(
          "DynamoDBInstallationStore - Warning in storing installation data: \n",
          "Failed saving installation data to installationStore"
        )
        return
      }

      await installationRepository.put({
        entityType,
        id: installType.id,
        userId: installation.user.id,
        [dataType]: { name: installType.name },
        installationData: installation,
        createdAt: new Date().toISOString(),
      })

      customLogger.info("", {
        message: `Storing new ${isEnterpriseInstall ? "enterprise" : "team"} installation data for ${installType.id}`,
        section: "storeInstallation",
        userId: installType.id,
      })

      return await installationRepository.put({
        entityType,
        id: installType.id,
        userId: installation.bot.userId,
        [dataType]: { name: installType.name },
        installationData: installation,
        createdAt: new Date().toISOString(),
      })
    } catch (e) {
      customLogger.error("DynamoDBInstallationStore - Error in storing installation data: ", e)

      throw e
    }
  }

  /**
   * @description Fetches installation details from DynamoDB - either ORG or TEAM entity type
   * @param {string} id
   * @returns {Promise<Installation>}
   */
  async fetchTeamInstallation(id) {
    try {
      const items = await installationRepository.query({ id })
      if (!items.length) {
        customLogger.warn("fetchTeamInstallation - Warning: \n", `Installation not found for the team ${id}`)
        return
      }
      return items[0].installationData
    } catch (error) {
      customLogger.error("fetchTeamInstallation - Error: ", error)
      throw error
    }
  }

  /**
   * @description Fetches installation details from DynamoDB - either ORG or TEAM entity type
   * @param {InstallationQuery<boolean>} installationQuery
   * @returns {Promise<Installation>}
   */
  async fetchInstallation(installationQuery) {
    try {
      const isEnterpriseInstall = installationQuery.isEnterpriseInstall && installationQuery.enterpriseId !== undefined
      //const installationType = isEnterpriseInstall ? "enterprise" : "team"

      // const entityType = isEnterpriseInstall ? "ORG" : "TEAM"
      const id = isEnterpriseInstall ? installationQuery.enterpriseId : installationQuery.teamId

      if (!id) {
        customLogger.warn("DynamoDBInstallationStore - Warning in fetching installation data: \n", "Failed fetching installation")
        return
      }
      const { userId } = installationQuery
      if (!userId) {
        customLogger.info("", {
          message: `Failed fetching user ${userId}`,
        })

        const data = await this.fetchTeamInstallation(id)
        return data
      }

      // customLogger.info("", {
      //   message: `Fetching ${installationType} installation data for team ${id} and user ${userId}`,
      //   section: "fetchInstallation",
      //   userId: id,
      // })

      const items = await installationRepository.query({ id, userId })

      if (!items.length) {
        const data = await this.fetchTeamInstallation(id)
        return data
      }
      return items[0].installationData
    } catch (e) {
      customLogger.error("DynamoDBInstallationStore - Error in fetching installation data: ", e)

      throw e
    }
  }

  /**
   * @description Deletes existing installation from DynamoDB - either ORG or TEAM entity type
   * @param {InstallationQuery<boolean>} installationQuery
   * @returns {Promise<void>}
   */
  async deleteInstallation(id, userId) {
    try {
      // const isEnterpriseInstall = installationQuery.isEnterpriseInstall && installationQuery.enterpriseId !== undefined

      // // const entityType = isEnterpriseInstall ? "ORG" : "TEAM"
      // const id = isEnterpriseInstall ? installationQuery.enterpriseId : installationQuery.teamId

      if (!id) {
        customLogger.warn("DynamoDBInstallationStore - Warning in deleting installation data:: \n", "Failed deleting installation")
        return
      }

      customLogger.info("", {
        message: `Deleting installation data for ${id}`,
        section: "deleteInstallation",
        userId: id,
      })
      return await installationRepository.delete({ id, userId })
    } catch (e) {
      customLogger.error("DynamoDBInstallationStore - Error in deleting installation data:: ", e)
      throw e
    }
  }
}

module.exports = { DynamoDBInstallationStore }

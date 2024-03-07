const { Installation, InstallationStore, InstallationQuery } = require("@slack/oauth")
const { Logger } = require("@slack/bolt")
const { query, putItem, deleteItem } = require("../utils/dynamo")

/**
 * @description Slack Bolt-compatible installation store backed by DynamoDB.
 * @implements {InstallationStore}
 */
module.exports.DynamoDBInstallationStore = class DynamoDBInstallationStore {
  /**
   * @description Stores a new installation in DynamoDB - either as ORG or TEAM entity type
   * @param {Installation} installation
   * @param {Logger?} logger
   * @returns {Promise<void>}
   */
  async storeInstallation(installation, logger) {
    if (installation.isEnterpriseInstall && installation.enterprise !== undefined) {
      logger.debug(`Storing new enterprise installation data for ${installation.enterprise.id}`)
      return await putItem(process.env.DYNAMO_TABLE_NAME, {
        entityType: "ORG",
        id: installation.enterprise.id,
        orgData: {
          name: installation.enterprise.name,
        },
        installationData: installation,
      })
    }
    if (installation.team !== undefined) {
      logger.debug(`Storing new team installation data for ${installation.team.id}`)
      return await putItem(process.env.DYNAMO_TABLE_NAME, {
        entityType: "TEAM",
        id: installation.team.id,
        teamData: {
          name: installation.team.name,
        },
        installationData: installation,
      })
    }
    throw new Error("Failed saving installation data to installationStore")
  }

  /**
   * @description Fetches installation details from DynamoDB - either ORG or TEAM entity type
   * @param {InstallationQuery<boolean>} installationQuery
   * @param {Logger?} logger
   * @returns {Promise<Installation>}
   */
  async fetchInstallation(installationQuery, logger) {
    if (installationQuery.isEnterpriseInstall && installationQuery.enterpriseId !== undefined) {
      logger.debug(`Fetching enterprise installation data for ${installationQuery.enterpriseId}`)
      const items = await query(process.env.DYNAMO_TABLE_NAME, {
        entityType: "ORG",
        id: installationQuery.enterpriseId,
      })
      if (!items.Count) {
        throw new Error(`Installation not found for enterprise ${installationQuery.enterpriseId}`)
      }
      return items.Items[0].installationData
    }
    if (installationQuery.teamId !== undefined) {
      logger.debug(`Fetching team installation data for ${installationQuery.teamId}`)
      const items = await query(process.env.DYNAMO_TABLE_NAME, {
        entityType: "TEAM",
        id: installationQuery.teamId,
      })
      if (!items.Count) {
        throw new Error(`Installation not found for team ${installationQuery.teamId}`)
      }
      return items.Items[0].installationData
    }
    throw new Error("Failed fetching installation")
  }

  /**
   * @description Deletes existing installation from DynamoDB - either ORG or TEAM entity type
   * @param {InstallationQuery<boolean>} query
   * @param {Logger?} logger
   * @returns {Promise<void>}
   */
  async deleteInstallation(query, logger) {
    if (installationQuery.isEnterpriseInstall && installationQuery.enterpriseId !== undefined) {
      logger.debug(`Deleting enterprise installation data for ${installationQuery.enterpriseId}`)
      return await deleteItem(process.env.DYNAMO_TABLE_NAME, {
        entityType: "ORG",
        id: installationQuery.enterpriseId,
      })
    }
    if (installationQuery.teamId !== undefined) {
      logger.debug(`Deleting team installation data for ${installationQuery.teamId}`)
      return await query(process.env.DYNAMO_TABLE_NAME, {
        entityType: "TEAM",
        id: installationQuery.teamId,
      })
    }
    throw new Error("Failed deleting installation")
  }
}

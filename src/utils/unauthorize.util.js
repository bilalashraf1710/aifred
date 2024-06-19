const { getUnauthorizeHomeView } = require("./blocks/homeBlocks")
const { WebClient } = require("@slack/web-api")
const { Installation } = require("@slack/oauth")
const { Logger } = require("@slack/bolt")

/**
 * @description Stores a new installation in DynamoDB - either as ORG or TEAM entity type
 * @param {Installation} installation
 * @param {Logger?} logger
 * @returns {Promise<void>}
 */
const sendUnauthorizeMessage = async (installation) => {
  const client = new WebClient(installation.bot.token)
  const view = getUnauthorizeHomeView()
  await client.views.publish({ user_id: installation.user.id, view })
}

module.exports = { sendUnauthorizeMessage }

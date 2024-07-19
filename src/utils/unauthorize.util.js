const { getUnauthorizeHomeView } = require("./blocks/homeBlocks")
const { WebClient } = require("@slack/web-api")
const { Installation } = require("@slack/oauth")

/**
 * @description Stores a new installation in DynamoDB - either as ORG or TEAM entity type
 * @param {Installation} installation
 * @returns {Promise<void>}
 */
const sendUnauthorizeMessage = async (installation, userId) => {
  const client = new WebClient(installation.bot.token)
  const view = getUnauthorizeHomeView()
  await client.views.publish({ user_id: userId, view })
}

module.exports = { sendUnauthorizeMessage }

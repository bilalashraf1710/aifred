const { Block } = require("@slack/bolt")

/**
 *
 * @param {string} message
 * @returns {Block[]}
 */
const unauthorizeBlock = (message) => {
  return [
    {
      type: "section",
      text: { type: "mrkdwn", text: message },
      accessory: {
        type: "button",
        action_id: "acknowledgeable_aifred_quota_exceeded",
        text: { type: "plain_text", text: "Authorize", emoji: true },
        url: `${process.env.BASE_URL}/slack/install`,
        style: "primary",
      },
    },
  ]
}

module.exports = { unauthorizeBlock }

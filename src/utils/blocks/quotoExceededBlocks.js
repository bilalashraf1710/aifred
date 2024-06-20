const { Block } = require("@slack/bolt")

/**
 *
 * @param {string} message
 * @param {string} stripeUrl
 * @returns {Block[]}
 */
const quotaExceededBlock = (message, stripeUrl) => {
  return [
    {
      type: "section",
      text: { type: "mrkdwn", text: message },
      accessory: {
        type: "button",
        action_id: "acknowledgeable_aifred_quota_exceeded",
        text: { type: "plain_text", text: "Manage Subscription", emoji: true },
        url: stripeUrl,
        style: "primary",
      },
    },
  ]
}

module.exports = { quotaExceededBlock }

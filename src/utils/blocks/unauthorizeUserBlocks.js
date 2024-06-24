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

const redirectionConfirmationModal = {
  type: "modal",
  title: { type: "plain_text", text: "Confirmation" },
  blocks: [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "_*You have been redirected to the installation link.*_\n _*Please install the app to use Alfred.*_\n _*Thanks*_",
      },
    },
    { type: "context", elements: [{ type: "mrkdwn", text: "\n\n" }] },
  ],
}

const unauthorizeModal = (message) => ({
  type: "modal",
  callback_id: "aaa_unauthorize_modal",
  external_id: "aaa_unauthorize_modal_external",
  title: {
    type: "plain_text",
    text: "My App",
    emoji: true,
  },
  blocks: [
    {
      type: "section",
      text: { type: "mrkdwn", text: message },
      accessory: {
        type: "button",
        action_id: "aifred_quota_exceeded",
        text: { type: "plain_text", text: "Authorize", emoji: true },
        url: `${process.env.BASE_URL}/slack/install`,
        style: "primary",
      },
    },
  ],
})

module.exports = { unauthorizeBlock, unauthorizeModal, redirectionConfirmationModal }

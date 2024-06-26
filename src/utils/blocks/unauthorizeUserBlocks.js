const { Block } = require("@slack/bolt")

/**
 *
 * @param {string} message
 * @returns {Block[]}
 */
const unauthorizeBlock = [
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Hi 👋, I'm Alfred, your AI-butler!\n\nBefore we get started, I just need a quick thumbs-up from you. Please authorize me to help you out. Once that’s done, I’ll be all set to assist you with anything you need.",
    },
  },
  {
    type: "actions",
    elements: [
      {
        type: "button",
        text: {
          type: "plain_text",
          text: ":thumbsup: You're Authorized, Alfred",
        },
        style: "primary",
        action_id: "acknowledgeable_aifred_quota_exceeded",
        url: `${process.env.BASE_URL}/slack/install`,
      },
    ],
  },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "_PS: that's our secret :zipper_mouth_face:. Nobody will know that you used my services with your responses._",
    },
  },
]

const unauthorizeModal = {
  callback_id: "aaa_unauthorize_modal",
  external_id: "aaa_unauthorize_modal_external_id",
  type: "modal",
  title: {
    type: "plain_text",
    text: "Get Started",
    emoji: true,
  },
  close: {
    type: "plain_text",
    text: "Close",
    emoji: true,
  },
  blocks: [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "Hi 👋, I'm Alfred, your AI-butler!\n\nBefore we get started, I just need a quick thumbs-up from you. Please authorize me to help you out. Once that’s done, I’ll be all set to assist you with anything you need.",
      },
    },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          text: {
            type: "plain_text",
            text: ":thumbsup: You're Authorized, Alfred",
          },
          style: "primary",
          action_id: "acknowledgeable_authorize_alfred",
          url: `${process.env.BASE_URL}/slack/install`,
        },
      ],
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "_PS: that's our secret :zipper_mouth_face:. Nobody will know that you used my services with your responses._",
      },
    },
  ],
}

module.exports = { unauthorizeBlock, unauthorizeModal }

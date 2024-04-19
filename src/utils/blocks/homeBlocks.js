const { HomeView } = require("@slack/bolt")
function getHomeiew(planType, interactions, totalInteractions, startDate, renewal) {}
/**
 * @type {HomeView}
 */
const homeView = {
  type: "home",
  callback_id: "aifred_home",
  blocks: [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: "Welcome to AIfred :wave:",
        emoji: true,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "Here you can manage your interactions, track your usage, and customize your experience. Use the buttons below to navigate.",
      },
    },
    {
      type: "header",
      text: {
        type: "plain_text",
        text: "Your Subscription",
        emoji: true,
      },
    },
    {
      type: "divider",
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `Plan: *FREE*\n:warning:Usage: *99%* (99 of 100 interactions/mo)\nBilling Start Date: *2024-01-01*\nNext Renewal: *2024-02-01*`,
      },
    },
    {
      type: "actions",
      block_id: "actions",
      elements: [
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "Upgrade",
            emoji: true,
          },
          style: "primary",
          value: "approve",
          action_id: "app_home_approve",
        },
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "View Invoices",
            emoji: true,
          },
          action_id: "app_home_details",
          value: "details",
        },
      ],
    },
    {
      type: "header",
      text: {
        type: "plain_text",
        text: "My Custom Instructions",
        emoji: true,
      },
    },
    {
      type: "divider",
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "_My name is Alex, I'm a PM working at Workato_",
      },
      accessory: {
        type: "overflow",
        options: [
          {
            text: {
              type: "plain_text",
              text: ":pencil2: Edit",
              emoji: true,
            },
            value: "edit",
          },
          {
            text: {
              type: "plain_text",
              text: ":wastebasket: Delete",
              emoji: true,
            },
            value: "delete",
          },
        ],
      },
    },
    {
      type: "header",
      text: {
        type: "plain_text",
        text: "My Custom Actions",
        emoji: true,
      },
    },
    {
      type: "divider",
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: ":it: *Translate* - _translate the given text to the Italian language_",
      },
      accessory: {
        type: "overflow",
        options: [
          {
            text: {
              type: "plain_text",
              text: ":pencil2: Edit",
              emoji: true,
            },
            value: "edit",
          },
          {
            text: {
              type: "plain_text",
              text: ":wastebasket: Delete",
              emoji: true,
            },
            value: "delete",
          },
        ],
      },
    },
    {
      type: "header",
      text: {
        type: "plain_text",
        text: "My Custom Tones",
        emoji: true,
      },
    },
    {
      type: "divider",
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: ":robot_face: *Terminator* - _direct and goal-focused, using concise language and technical terms, often punctuated with iconic phrases like \"I'll be back\", embodying the relentless, machine-like determination of Arnold Schwarzenegger's character._",
      },
      accessory: {
        type: "overflow",
        options: [
          {
            text: {
              type: "plain_text",
              text: ":pencil2: Edit",
              emoji: true,
            },
            value: "edit",
          },
          {
            text: {
              type: "plain_text",
              text: ":wastebasket: Delete",
              emoji: true,
            },
            value: "delete",
          },
        ],
      },
    },
  ],
}

module.exports = { homeView }

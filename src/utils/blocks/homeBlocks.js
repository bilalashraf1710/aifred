const { Block, HomeView, ModalView } = require("@slack/bolt")
const { Action } = require("../../models/action.model")
const { Instruction } = require("../../models/instruction.model")
const { Plan } = require("../../models/plan.model")

/**
 * @param {string} stripe
 * @param {Plan} plan
 * @param {Block[]} actionBlockKit
 * @param {Block[]} instructionBlockKit
 * @returns {HomeView}
 */
const getHomeView = (stripe, plan, actionBlockKit, instructionBlockKit, isAuthorized) => {
  return {
    type: "home",
    blocks: isAuthorized
      ? [
          {
            type: "rich_text",
            elements: [
              {
                type: "rich_text_section",
                elements: [
                  {
                    type: "text",
                    text: "Hi ",
                  },
                  {
                    type: "emoji",
                    name: "wave",
                  },
                  {
                    type: "text",
                    text: ", I'm Alfred, your AI-butler!\n\nI hope you're having a great day. I'm here to make your daily tasks easier. Here's how you can call on me:",
                  },
                ],
              },
              {
                type: "rich_text_list",
                elements: [
                  {
                    type: "rich_text_section",
                    elements: [
                      {
                        type: "text",
                        text: "Message Shortcut",
                        style: {
                          bold: true,
                        },
                      },
                      {
                        type: "text",
                        text: ": Click on a message, then select the 3 dots menu. Choose ",
                      },
                      {
                        type: "text",
                        text: "Ask Alfred Anything",
                        style: {
                          code: true,
                        },
                      },
                      {
                        type: "text",
                        text: " or ",
                      },
                      {
                        type: "text",
                        text: "Reply with Alfred",
                        style: {
                          code: true,
                        },
                      },
                      {
                        type: "text",
                        text: ".",
                      },
                    ],
                  },
                  {
                    type: "rich_text_section",
                    elements: [
                      {
                        type: "text",
                        text: "Global Shortcut & Search",
                        style: {
                          bold: true,
                        },
                      },
                      {
                        type: "text",
                        text: ": Click the ",
                      },
                      {
                        type: "text",
                        text: "Run shortcut",
                        style: {
                          code: true,
                        },
                      },
                      {
                        type: "text",
                        text: " icon or use the ",
                      },
                      {
                        type: "text",
                        text: "Search",
                        style: {
                          code: true,
                        },
                      },
                      {
                        type: "text",
                        text: " bar. Type ",
                      },
                      {
                        type: "text",
                        text: "Ask Alfred Anything",
                        style: {
                          code: true,
                        },
                      },
                      {
                        type: "text",
                        text: " or ",
                      },
                      {
                        type: "text",
                        text: "Reply with Alfred",
                        style: {
                          code: true,
                        },
                      },
                      {
                        type: "text",
                        text: ".",
                      },
                    ],
                  },
                  {
                    type: "rich_text_section",
                    elements: [
                      {
                        type: "text",
                        text: "Command",
                        style: {
                          bold: true,
                        },
                      },
                      {
                        type: "text",
                        text: ": Use the command ",
                      },
                      {
                        type: "text",
                        text: "/ask_alfred_anything",
                        style: {
                          code: true,
                        },
                      },
                      {
                        type: "text",
                        text: " or ",
                      },
                      {
                        type: "text",
                        text: "/reply_with_alfred <text>",
                        style: {
                          code: true,
                        },
                      },
                      {
                        type: "text",
                        text: ".",
                      },
                    ],
                  },
                  {
                    type: "rich_text_section",
                    elements: [
                      {
                        type: "text",
                        text: "DM",
                        style: {
                          bold: true,
                        },
                      },
                      {
                        type: "text",
                        text: ": Start a direct message with ",
                      },
                      {
                        type: "text",
                        text: "Alfred",
                        style: {
                          code: true,
                        },
                      },
                      {
                        type: "text",
                        text: " for a more personal 1:1 conversation.",
                      },
                    ],
                  },
                ],
                style: "bullet",
              },
              {
                type: "rich_text_section",
                elements: [
                  {
                    type: "text",
                    text: "\nI'm here, ready to help you. Let's give it a try and see what happens. I'm excited to finally work together! ",
                  },
                  {
                    type: "emoji",
                    name: "tada",
                  },
                ],
              },
              {
                type: "rich_text_section",
                elements: [
                  {
                    type: "text",
                    text: "\nPS: If you have any questions ",
                  },
                  {
                    type: "emoji",
                    name: "ring_buoy",
                  },
                  {
                    type: "text",
                    text: ", feel free to drop me an email at ",
                  },
                  {
                    type: "link",
                    url: "mailto:support@aifred.bot",
                    text: "support@aifred.bot",
                  },
                  {
                    type: "text",
                    text: ". I'll discuss it with my team and get back to you. ",
                  },
                  {
                    type: "emoji",
                    name: "hugging_face",
                  },
                ],
              },
            ],
          },
          { type: "header", text: { type: "plain_text", text: "Your Subscription", emoji: true } },
          { type: "divider" },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text:
                `Plan: *${plan?.name.toUpperCase() || "STARTER"}* (${plan?.status.toUpperCase() || "TRIALING"})\n` +
                `Monthly Credits Available: *${plan?.interactionsLeft}/${plan?.interactions}*\n` +
                `Billing Start Date: *${new Date(plan?.startDate).toISOString().split("T")[0]}*\n` +
                `Next Renewal: *${new Date(plan?.endDate).toISOString().split("T")[0]}*`,
            },
          },
          {
            type: "actions",
            elements: [
              {
                type: "button",
                text: { type: "plain_text", text: "Manage Plan", emoji: true },
                value: "details",
                url: stripe,
                action_id: "acknowledgeable_stripe_billing_session",
              },
            ],
          },
          { type: "header", text: { type: "plain_text", text: "Customize Your Alfred", emoji: true } },
          { type: "divider" },
          {
            type: "section",
            text: { type: "mrkdwn", text: "Select an option to customize me:" },
            accessory: {
              type: "static_select",
              placeholder: { type: "plain_text", text: "Select an option", emoji: true },
              options: [
                { text: { type: "plain_text", text: "Add Custom Instruction", emoji: true }, value: "add_custom_instruction" },
                { text: { type: "plain_text", text: "Add Custom Action", emoji: true }, value: "add_custom_action" },
              ],
              action_id: "home_add_action_or_instruction", // Assign an action_id
            },
          },
          { type: "header", text: { type: "plain_text", text: "My Custom Instructions", emoji: true } },
          { type: "divider" },
          ...instructionBlockKit,
          { type: "header", text: { type: "plain_text", text: "My Custom Actions", emoji: true } },
          { type: "divider" },
          ...actionBlockKit,
        ]
      : [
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
                action_id: "authorize_alfred",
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
}

/**
 * @param {Action} action
 * @param {string} callback_id
 * @returns {ModalView}
 */
const getActionView = ({ name, description, prompt, outputFormat } = {}, callback_id = "home_action_save") => {
  return {
    type: "modal",
    callback_id,
    title: {
      type: "plain_text",
      text: "Tweak Your Action",
      emoji: true,
    },
    submit: {
      type: "plain_text",
      text: "Save Action, Alfred",
      emoji: true,
    },
    close: {
      type: "plain_text",
      text: "Cancel",
      emoji: true,
    },
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Simply define the instructions for your custom action and choose your preferred response format. I’ll take care of the rest, ensuring your results are tailored just the way you like!",
        },
      },
      {
        type: "input",
        block_id: "name_input",
        element: {
          type: "plain_text_input",
          action_id: "name_input_action",
          initial_value: name ?? "",
          placeholder: {
            type: "plain_text",
            text: "Enter a unique name for your action.",
          },
        },
        label: {
          type: "plain_text",
          text: "Name Your Action",
          emoji: true,
        },
      },
      {
        type: "input",
        block_id: "short_description_input",
        optional: true,
        element: {
          type: "plain_text_input",
          action_id: "short_description_input_action",
          initial_value: description ?? "",
          placeholder: {
            type: "plain_text",
            text: "Briefly describe what this action will achieve.",
          },
        },
        label: {
          type: "plain_text",
          text: "Describe Your Action",
          emoji: true,
        },
      },
      {
        type: "input",
        block_id: "instructions_input",
        element: {
          type: "plain_text_input",
          multiline: true,
          action_id: "plain_text_input_action",
          initial_value: prompt ?? "",
          placeholder: {
            type: "plain_text",
            text: "Just type your instructions or questions here, and I'll apply them to the selected messages to create your custom action and deliver the results.",
          },
        },
        label: {
          type: "plain_text",
          text: "Tell Me What I Need To Do",
          emoji: true,
        },
      },
      {
        type: "input",
        block_id: "output_format",
        optional: true,
        element: {
          initial_value: outputFormat ?? "",
          type: "plain_text_input",
          multiline: true,
          action_id: "format_input",
          placeholder: {
            type: "plain_text",
            text: "Optional: Specify how you'd like the response, e.g., bullet points, JSON, XML, a concise title (up to 50 chars), or a detailed description.",
          },
        },
        label: {
          type: "plain_text",
          text: "Choose Output Format",
          emoji: true,
        },
      },
    ],
  }
}

/**
 * @param {string} instruction
 * @param {string} callback_id
 * @returns {ModalView}
 */
const getInstructionView = (instruction = "", callback_id = "home_instruction_save") => {
  return {
    type: "modal",
    callback_id,
    title: { type: "plain_text", text: "Your Preferences", emoji: true },
    submit: { type: "plain_text", text: "Save Changes, Alfred", emoji: true },
    close: { type: "plain_text", text: "Cancel", emoji: true },
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Right here is where you can tell me all about yourself and how you like things done. Sharing these details helps me serve you better. Just type away, and I'll take it from there!",
        },
      },
      {
        type: "input",
        block_id: "instructions_input",
        label: { type: "plain_text", text: "Alfred's Custom Instructions" },
        element: {
          type: "plain_text_input",
          multiline: true,
          action_id: "instructions_input_action",
          initial_value: instruction,
          max_length: 1000,
        },
      },
    ],
  }
}

/**
 * @param {string} callback_id
 * @returns {ModalView}
 */
const getDeleteInstructionView = (callback_id) => {
  return {
    type: "modal",
    callback_id,
    title: { type: "plain_text", text: "Delete Instructions?", emoji: true },
    submit: { type: "plain_text", text: "Yes, Alfred", emoji: true },
    close: { type: "plain_text", text: "No", emoji: true },
    blocks: [{ type: "section", text: { type: "mrkdwn", text: "Do you want to delete these instructions?" } }],
  }
}

/**
 * @param {string} callback_id
 * @returns {ModalView}
 */
const getDeleteActionView = (callback_id, name) => {
  return {
    type: "modal",
    callback_id,
    title: { type: "plain_text", text: "Delete Custom Action?", emoji: true },
    submit: { type: "plain_text", text: "Yes, Alfred", emoji: true },
    close: { type: "plain_text", text: "No", emoji: true },
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `Are you sure that you want to delete the custom action *${name}*?\nYou won't be able to use it anymore.`,
        },
      },
    ],
  }
}

/**
 * @param {Action[]} actions
 * @returns {Block[]}
 */
const getActionBlocks = (actions) => {
  return actions.map(({ id, name, description }) => {
    return {
      type: "section",
      text: { type: "mrkdwn", text: `${name}` + (description ? `- _${description}_ ` : "") },
      accessory: {
        action_id: `home_edit_or_delete_action_${id}`,
        type: "overflow",
        options: [
          { text: { type: "plain_text", text: ":pencil2: Edit", emoji: true }, value: "edit" },
          { text: { type: "plain_text", text: ":wastebasket: Delete", emoji: true }, value: "delete" },
        ],
      },
    }
  })
}

/**
 * @param {Instruction[]} instructions
 * @returns {Block[]}
 */
const getInstructionBlocks = (instructions) => {
  return instructions.map(({ id, instruction }) => {
    return {
      type: "section",
      text: { type: "mrkdwn", text: `_${instruction}_` },
      accessory: {
        action_id: `home_edit_or_delete_instruction_${id}`,
        type: "overflow",
        options: [
          { text: { type: "plain_text", text: ":pencil2: Edit", emoji: true }, value: "edit" },
          { text: { type: "plain_text", text: ":wastebasket: Delete", emoji: true }, value: "delete" },
        ],
      },
    }
  })
}

/**
 * @type {HomeView}
 */
// const homeView = {
//   type: "home",
//   callback_id: "aifred_home",
//   blocks: [
//     { type: "header", text: { type: "plain_text", text: "Welcome to AIfred :wave:", emoji: true } },
//     {
//       type: "section",
//       text: {
//         type: "mrkdwn",
//         text: "Here you can manage your interactions, track your usage, and customize your experience. Use the buttons below to navigate.",
//       },
//     },
//     { type: "header", text: { type: "plain_text", text: "Your Subscription", emoji: true } },
//     { type: "divider" },
//     {
//       type: "section",
//       text: {
//         type: "mrkdwn",
//         text: `Plan: *FREE*\n:warning:Usage: *99%* (99 of 100 interactions/mo)\nBilling Start Date: *2024-01-01*\nNext Renewal: *2024-02-01*`,
//       },
//     },
//     {
//       type: "actions",
//       block_id: "actions",
//       elements: [
//         {
//           type: "button",
//           text: { type: "plain_text", text: "Upgrade", emoji: true },
//           style: "primary",
//           value: "approve",
//           action_id: "app_home_approve",
//         },
//         {
//           type: "button",
//           text: { type: "plain_text", text: "View Invoices", emoji: true },
//           action_id: "app_home_details",
//           value: "details",
//         },
//       ],
//     },
//     { type: "header", text: { type: "plain_text", text: "My Custom Instructions", emoji: true } },
//     { type: "divider" },
//     {
//       type: "section",
//       text: { type: "mrkdwn", text: "_My name is Alex, I'm a PM working at Workato_" },
//       accessory: {
//         type: "overflow",
//         options: [
//           { text: { type: "plain_text", text: ":pencil2: Edit", emoji: true }, value: "edit" },
//           { text: { type: "plain_text", text: ":wastebasket: Delete", emoji: true }, value: "delete" },
//         ],
//       },
//     },
//     { type: "header", text: { type: "plain_text", text: "My Custom Actions", emoji: true } },
//     { type: "divider" },
//     {
//       type: "section",
//       text: { type: "mrkdwn", text: ":it: *Translate* - _translate the given text to the Italian language_" },
//       accessory: {
//         type: "overflow",
//         options: [
//           { text: { type: "plain_text", text: ":pencil2: Edit", emoji: true }, value: "edit" },
//           { text: { type: "plain_text", text: ":wastebasket: Delete", emoji: true }, value: "delete" },
//         ],
//       },
//     },
//     { type: "header", text: { type: "plain_text", text: "My Custom Tones", emoji: true } },
//     { type: "divider" },
//     {
//       type: "section",
//       text: {
//         type: "mrkdwn",
//         text: ":robot_face: *Terminator* - _direct and goal-focused, using concise language and technical terms, often punctuated with iconic phrases like \"I'll be back\", embodying the relentless, machine-like determination of Arnold Schwarzenegger's character._",
//       },
//       accessory: {
//         type: "overflow",
//         options: [
//           { text: { type: "plain_text", text: ":pencil2: Edit", emoji: true }, value: "edit" },
//           { text: { type: "plain_text", text: ":wastebasket: Delete", emoji: true }, value: "delete" },
//         ],
//       },
//     },
//   ],
// }

// /**
//  *
//  * @param {string} url
//  * @returns {ModalView}
//  */
// function getHomeManageSubscription(url) {
//   return {
//     type: "modal",
//     title: { type: "plain_text", text: "Redirecting..." },
//     blocks: [
//       {
//         type: "section",
//         text: { type: "mrkdwn", text: `You are being redirected to Stripe. \nClick <${url}|here> to proceed.` },
//       },
//     ],
//   }
// }

const getUnauthorizeHomeView = () => {
  return {
    type: "home",
    blocks: [
      { type: "header", text: { type: "plain_text", text: "Hi :wave: I'm Alfred, your AI-butler", emoji: true } },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "This is where you can tweak me, switch up your plan for extra credits each month, toss in some fresh tones or instructions, and a bunch more.\n\nTo get me going, just holler *Alfred* out loud or (even better) hit the Slack Shortcut or Command *Ask Alfred Anything*.",
        },
      },
      { type: "divider" },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: { type: "plain_text", text: "Authorize", emoji: true },
            value: "details",
            url: `${process.env.BASE_URL}/slack/install`,
            action_id: "acknowledgeable_stripe_billing_session",
          },
        ],
      },
    ],
  }
}

module.exports = {
  getHomeView,
  getActionBlocks,
  getInstructionBlocks,
  getActionView,
  getInstructionView,
  getDeleteInstructionView,
  getDeleteActionView,
  getUnauthorizeHomeView,
}

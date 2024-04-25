const { HomeView } = require("@slack/bolt")
function getHomeiew(planType, interactions, totalInteractions, startDate, renewal) {}
/**
 * @returns {HomeView}
 */

const getHomeView = (stripe, actionBlockKit, instructionBlockKit) => {
  const homeView = {
    type: "home",
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: "Hi :wave: I'm Alfred, your AI-butler",
          emoji: true,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "This is where you can tweak me, switch up your plan for extra credits each month, toss in some fresh tones or instructions, and a bunch more.\n\nTo get me going, just holler *Alfred* out loud or (even better) hit the Slack Shortcut or Command *Ask Alfred Anything*.",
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
          text: "Plan: *STARTER* (TRIALING)\nMonthly Credits Available: *687/1000*\nBilling Start Date: *2024-01-01*\nNext Renewal: *2024-02-01*",
        },
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "Manage Plan",
              emoji: true,
            },
            value: "details",
            url: stripe,
          },
        ],
      },
      {
        type: "header",
        text: {
          type: "plain_text",
          text: "Customize Your Alfred",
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
          text: "Select an option to customize me:",
        },
        accessory: {
          type: "static_select",
          placeholder: {
            type: "plain_text",
            text: "Select an option",
            emoji: true,
          },
          options: [
            {
              text: {
                type: "plain_text",
                text: "Add Custom Instruction",
                emoji: true,
              },
              value: "add_custom_instruction",
            },
            {
              text: {
                type: "plain_text",
                text: "Add Custom Action",
                emoji: true,
              },
              value: "add_custom_action",
            },
          ],
          action_id: "home_add_action_or_instruction", // Assign an action_id
        },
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
      ...instructionBlockKit,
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
      ...actionBlockKit,
    ],
  }
  return homeView
}

const getActionView = (name = "", description = "", prompt = "", callback_id = "home_action_save") => {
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
      text: "Submit",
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
          text: "Here’s where you get to pick a name and a description for me. These details pop up whenever you call on me with the *Ask Alfred Anything* shortcut. The instructions? Those are the secret sauce—I use them along with my top-notch AI skills to take care of your requests.",
        },
      },
      {
        type: "input",
        block_id: "name_input",
        label: {
          type: "plain_text",
          text: "Action's Name",
        },
        element: {
          type: "plain_text_input",
          action_id: "name_input_action",
          initial_value: name,
        },
      },
      {
        type: "input",
        block_id: "short_description_input",
        label: {
          type: "plain_text",
          text: "Short Description",
        },
        element: {
          type: "plain_text_input",
          action_id: "short_description_input_action",
          initial_value: description,
        },
      },
      {
        type: "input",
        block_id: "instructions_input",
        label: {
          type: "plain_text",
          text: "Alfred's Instructions",
        },
        element: {
          type: "plain_text_input",
          multiline: true,
          action_id: "plain_text_input_action",
          initial_value: prompt,
        },
      },
    ],
  }
  r
}

const getInstructionView = (instruction = "", callback_id = "home_instruction_save") => {
  return {
    type: "modal",
    callback_id,
    title: {
      type: "plain_text",
      text: "Your Preferences",
      emoji: true,
    },
    submit: {
      type: "plain_text",
      text: "Save Changes, Alfred",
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
          text: "Right here is where you can tell me all about yourself and how you like things done. Sharing these details helps me serve you better. Just type away, and I'll take it from there!",
        },
      },
      {
        type: "input",
        block_id: "instructions_input",
        label: {
          type: "plain_text",
          text: "Alfred's Custom Instructions",
        },
        element: {
          type: "plain_text_input",
          multiline: true,
          action_id: "instructions_input_action",
          initial_value: instruction,
        },
      },
    ],
  }
}

const getDeleteInstructionView = (callback_id) => {
  return {
    type: "modal",
    callback_id,
    title: {
      type: "plain_text",
      text: "Delete Instructions?",
      emoji: true,
    },
    submit: {
      type: "plain_text",
      text: "Yes, Alfred",
      emoji: true,
    },
    close: {
      type: "plain_text",
      text: "No",
      emoji: true,
    },
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Do you want to delete these instructions?",
        },
      },
    ],
  }
}

const getDeleteActionView = (callback_id) => {
  return {
    type: "modal",
    callback_id,
    title: {
      type: "plain_text",
      text: "Delete Custom Action?",
      emoji: true,
    },
    submit: {
      type: "plain_text",
      text: "Yes, Alfred",
      emoji: true,
    },
    close: {
      type: "plain_text",
      text: "No",
      emoji: true,
    },
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Are you sure that you want to delete the custom action *xxxx*?\nYou won't be able to use it anymore.",
        },
      },
    ],
  }
}

module.exports = { getHomeView, getActionView, getInstructionView, getDeleteInstructionView, getDeleteActionView }

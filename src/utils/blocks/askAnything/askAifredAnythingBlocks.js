const { SectionBlock } = require("@slack/bolt")
const { getExternalId } = require("../../askAifredAnything")

const options = [
  {
    text: {
      type: "mrkdwn",
      text: ":question: *Ask* - Got questions about messages, channels, or threads? Just ask away and I'll get you the answers",
    },
    value: "ask",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":nerd_face: *Chat* - Feel free to chat 1:1 on any topic, not just work-related. I’m here to engage and share knowledge.",
    },
    value: "chat",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":wrench: *Custom Actions* - Choose from the tasks you've defined, and I'll handle them for you.",
    },
    value: "custom_actions",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":mag_right: *Elaborate* - Unclear about a message or need more details? Ask me, and I’ll clarify or provide deeper explanations.",
    },
    value: "elaborate",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":globe_with_meridians: *Translate* - Quickly translate messages or any text between multiple languages.",
    },
    value: "translate",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":pencil2: *Reply* - Let me polish your text for clarity and impact by adjusting tone, style, or correcting grammatical errors.",
    },
    value: "refine",
  },
  {
    text: {
      type: "mrkdwn",
      text: ":bar_chart: *Summarize* - Need a quick summary or action plan? I'll condense information into actionable insights and outline tasks.",
    },
    value: "summarize",
  },
]

/**
 * @param {object} param
 * @param {string} param.private_metadata
 * @returns
 */
const getAskAnythingModal = ({ private_metadata, defaultOption }) => ({
  type: "modal",
  private_metadata,
  callback_id: "ask_aifred_anything",
  title: { type: "plain_text", text: "Ask Me Anything", emoji: true },
  submit: { type: "plain_text", text: "Let's Go, Alfred", emoji: true },
  close: { type: "plain_text", text: "Close", emoji: true },
  blocks: [
    {
      block_id: "aifred_features",
      type: "section",

      text: {
        type: "mrkdwn",
        text: "Hi, I'm Alfred :wave:, your AI-butler.\nHow can I help you today?",
      },
      accessory: {
        type: "radio_buttons",
        focus_on_load: false,
        initial_option: options.find((opt) => opt.value === (defaultOption || "ask")),
        options,
        action_id: "acknowledgeable_aaa_radio_button_select",
      },
    },
  ],
})

const thinkingModal = {
  type: "modal",
  callback_id: "aaa_thinking_modal",
  external_id: getExternalId("thinking_modal_external"),
  title: { type: "plain_text", text: "Thinking ..." },
  close: { type: "plain_text", text: "Stop, Alfred." },
  blocks: [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "Just working on your request now! :thinking_face:\nIt might take a little while, so hang tight.",
      },
    },
    { type: "context", elements: [{ type: "mrkdwn", text: "\n\n" }] },
  ],
}

const goingBackModal = {
  type: "modal",
  callback_id: "aaa_thinking_modal",
  external_id: getExternalId("going_back_modal"),
  title: { type: "plain_text", text: "Going Back ..." },
  close: { type: "plain_text", text: "Stop, Alfred." },
  blocks: [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "Just working on your request now! :thinking_face:\nIt might take a little while, so hang tight.",
      },
    },
    { type: "context", elements: [{ type: "mrkdwn", text: "\n\n" }] },
  ],
}

// const getBlocks = ({ flow, elements, channelName }) => [
//   { type: "section", text: { type: "mrkdwn", text: getResultDescription(flow) } },
//   ...getRichTextBlock({ flow, elements }),
//   //   ...askFlowSection(flow),
//   ...elaborateFlowSection(flow),
//   ...feedbackBlocks,
//   sendAsMeButtonBlock({ channelName }),
// ]

// const getAskAifredAnswerModal = (elements = [], private_metadata, flow, channelName = "#xyz") => {
//   const title = getResultTitle(flow)
//   const blocks = getBlocks({ flow, elements, channelName })

//   return {
//     type: "modal",
//     private_metadata,
//     callback_id: "aaa_result_modal",
//     external_id: "aaa_result_modal_e",
//     title: { type: "plain_text", text: title },
//     submit: {
//       type: "plain_text",
//       text: "Let's Do, Alfred",
//     },
//     close: {
//       type: "plain_text",
//       text: "Close",
//     },
//     blocks,
//   }
// }

/**
 * @type {SectionBlock}
 */
const chatMessageBlock = {
  type: "section",
  text: {
    type: "mrkdwn",
    text: "Hi :wave: I'm Alfred, your AI-butler!\n\nFeel free to DM me just like any other colleague, and I'll get back to you in a thread. If you edit your original message, I'll update my response to match. This \"hidden channel\" is your secret tool to access my full range of knowledge, for anything at all—not just messages. Think of it as a private chat with your buddy :handshake:.\n\nWhy not drop me a line right below? Let's get chatting, mate! :rocket:",
  },
}

module.exports = {
  getAskAnythingModal,
  thinkingModal,
  goingBackModal,
  chatMessageBlock,
}

const { feedbackBlocks, getResultDescription, getResultTitle, getRichTextBlock, buttonDescription } = require("./askAifredResultBlocks")

const getAskAnythingBlock = ({ private_metadata }) => {
  return {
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
        text: { type: "mrkdwn", text: "Hi, I'm Alfred :wave:, your AI-butler.\nHow can I help you today?" },
        accessory: {
          type: "radio_buttons",
          options: [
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
                text: ":pencil2: *Refine* - Let me polish your text for clarity and impact by adjusting tone, style, or correcting grammatical errors.",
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
          ],
          action_id: "aaa_radio_button_select",
        },
      },
    ],
  }
}

const getThinkingModal = () => {
  return {
    type: "modal",
    callback_id: "aaa_thinking_modal",
    external_id: "thinking",
    title: { type: "plain_text", text: "Thinking.." },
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
}

const askFlowChatButton = (flow) =>
  flow === "ask"
    ? [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: "Do you have another question? Just ask!",
          },
          accessory: {
            type: "button",
            text: {
              type: "plain_text",
              text: "Ask Question, Alfred",
            },
            action_id: "ask_again_action",
          },
        },
      ]
    : []

const getAskAifredAnswerModal = (elements = [], private_metadata, flow) => {
  const blocks = [
    ...getResultDescription(flow),
    ...getRichTextBlock({ flow, elements }),
    ...askFlowChatButton(flow),
    ...feedbackBlocks,
    ...buttonDescription,
  ]
  return {
    type: "modal",
    private_metadata,
    callback_id: "aaa_result_modal",
    external_id: "translation_result",
    title: getResultTitle(flow),
    submit: { type: "plain_text", text: "Send As Me, Alfred" },
    close: { type: "plain_text", text: "Close" },
    // blocks: [
    //   { type: "section", text: { type: "mrkdwn", text: getResultDescription(flow) } },
    //   {
    //     type: "input",
    //     block_id: "rich_text_block",
    //     label: { type: "plain_text", text: getRichBlockHeader(flow) },
    //     element: {
    //       type: "rich_text_input",
    //       action_id: "rich_text_input_action",
    //       initial_value: { type: "rich_text", elements },
    //       dispatch_action_config: {
    //         trigger_actions_on: ["on_character_entered"],
    //       },
    //       focus_on_load: true,
    //     },
    //   },
    //   ...feedbackBlocks,
    //   {
    //     type: "context",
    //     elements: [
    //       {
    //         type: "mrkdwn",
    //         text: "If you click *Send As Me, Alfred*, I'll post the text in the Slack channel *#xyz* as a *Reply in thread* written by you. It won't appear as me, Alfred, your AI-butler.",
    //       },
    //     ],
    //   },
    // ],
    blocks,
  }
}

const chatMessageBlock = [
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Hi :wave: I'm Alfred, your AI-butler!\n\nFeel free to DM me just like any other colleague, and I'll get back to you in a thread. If you edit your original message, I'll update my response to match. This \"hidden channel\" is your secret tool to access my full range of knowledge, for anything at all—not just messages. Think of it as a private chat with your buddy :handshake:.\n\nWhy not drop me a line right below? Let's get chatting, mate! :rocket:",
    },
  },
]

module.exports = { getAskAnythingBlock, getThinkingModal, getAskAifredAnswerModal, chatMessageBlock }

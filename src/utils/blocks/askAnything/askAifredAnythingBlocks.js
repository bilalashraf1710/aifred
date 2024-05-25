const { Block, SectionBlock } = require("@slack/bolt")
const { feedbackBlocks, getResultDescription, getResultTitle, getRichTextBlock, sendAsMeButtonBlock } = require("./askAifredResultBlocks")
const { elaborateMiddleSections } = require("./elaborateBlocks")
const { askChatSection } = require("./askBlocks")
const { changeSummaryStyleBlocks } = require("./summarizeBlocks")
const { SelectedOption } = require("../../enums/askAnything.enum")

/**
 * @param {object} param
 * @param {string} param.private_metadata
 * @returns
 */
const getAskAnythingModal = ({ private_metadata }) => {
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

        text: {
          type: "mrkdwn",
          text: "Hi, I'm Alfred :wave:, your AI-butler.\nHow can I help you today?",
        },
        accessory: {
          type: "radio_buttons",
          focus_on_load: false,
          initial_option: {
            text: {
              type: "mrkdwn",
              text: ":question: *Ask* - Got questions about messages, channels, or threads? Just ask away and I'll get you the answers",
            },
            value: "ask",
          },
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
    external_id: "thinking_external",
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
}

const askFlowSection = (flow) => (flow === SelectedOption.ASK ? [askChatSection] : [])

const elaborateFlowSection = (flow) => (flow === SelectedOption.ELABORATE ? elaborateMiddleSections : [])

const changeSummaryStyle = (flow) => (flow === SelectedOption.SUMMARIZE ? changeSummaryStyleBlocks : [])

const getAskAifredAnswerModal = (elements = [], private_metadata, flow, channelName = "#xyz") => {
  const title = getResultTitle(flow)
  const description = getResultDescription(flow)
  const blocks = [
    { type: "section", text: { type: "mrkdwn", text: description } },
    ...getRichTextBlock({ flow, elements }),
    ...askFlowSection(flow),
    ...elaborateFlowSection(flow),
    ...changeSummaryStyle(flow),
    ...feedbackBlocks,
    sendAsMeButtonBlock({ channelName, flow }),
  ]
  return {
    type: "modal",
    private_metadata,
    callback_id: "aaa_result_modal",
    external_id: "aaa_result_modal_external_id",
    title: { type: "plain_text", text: title },
    submit: {
      type: "plain_text",
      text: flow === SelectedOption.SUMMARIZE ? "DM To Me, Alfred" : "Send As Me, Alfred",
    },
    close: {
      type: "plain_text",
      text: flow === SelectedOption.SUMMARIZE ? "Cancel" : "Close",
    },
    blocks,
  }
}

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
  getThinkingModal,
  getAskAifredAnswerModal,
  chatMessageBlock,
}

const { ModalView } = require("@slack/bolt")

/**
 *
 * @param {string} private_metadata
 * @return {ModalView}
 */
function getRefineTextModal(private_metadata) {
  return {
    type: "modal",
    callback_id: "refine-text-modal",
    private_metadata,
    title: { type: "plain_text", text: "Alfred, Your Wordsmith!", emoji: true },
    submit: { type: "plain_text", text: "Refine Text, Alfred", emoji: true },
    close: { type: "plain_text", text: "Cancel", emoji: true },
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: "Enhance your writing with my help! I’ll improve clarity, adjust the tone, and correct any grammatical errors to make sure your text makes an impact.",
        },
      },
      {
        type: "input",
        block_id: "text_input",
        element: {
          type: "rich_text_input",
          action_id: "rich_text_input-action",
          dispatch_action_config: {
            trigger_actions_on: ["on_character_entered"],
          },
          focus_on_load: true,
          placeholder: { type: "plain_text", text: "Enter text" },
        },
        label: { type: "plain_text", text: "Text to Refine", emoji: true },
      },
      {
        type: "input",
        block_id: "style_selection",
        element: {
          type: "static_select",
          placeholder: { type: "plain_text", text: "Select a scope", emoji: true },
          options: [
            { text: { type: "plain_text", text: ":dart: Enhance clarity" }, value: "enhance_clarity" },
            { text: { type: "plain_text", text: ":abc: Spelling & Grammar" }, value: "spelling_grammar" },
            { text: { type: "plain_text", text: ":scissors: Make shorter" }, value: "make_shorter" },
            { text: { type: "plain_text", text: ":page_with_curl: Make longer" }, value: "make_longer" },
            { text: { type: "plain_text", text: ":baby: Simplify for understanding" }, value: "simplify" },
            { text: { type: "plain_text", text: ":wrench: Technical specificity" }, value: "technical" },
            { text: { type: "plain_text", text: ":speech_balloon: Add questions" }, value: "add_questions" },
          ],
          action_id: "scope",
        },
        label: { type: "plain_text", text: "Choose how you'd like to adjust your text", emoji: true },
      },
      {
        type: "input",
        block_id: "tone_selection",
        element: {
          type: "static_select",
          placeholder: { type: "plain_text", text: "Select a tone", emoji: true },
          options: [
            { text: { type: "plain_text", text: ":briefcase: Professional" }, value: "professional" },
            { text: { type: "plain_text", text: ":hugging_face: Emphatic" }, value: "emphatic" },
            { text: { type: "plain_text", text: ":simple_smile: Casual" }, value: "casual" },
            { text: { type: "plain_text", text: ":white_circle: Neutral" }, value: "neutral" },
            { text: { type: "plain_text", text: ":mortar_board: Educational" }, value: "educational" },
            { text: { type: "plain_text", text: ":handshake: Persuasive" }, value: "persuasive" },
            { text: { type: "plain_text", text: ":wave: Friendly" }, value: "friendly" },
            { text: { type: "plain_text", text: ":rocket: Inspirational" }, value: "inspirational" },
          ],
          action_id: "tone",
        },
        label: { type: "plain_text", text: "Select the desired tone for your text", emoji: true },
      },
    ],
  }
}

module.exports = { getRefineTextModal }

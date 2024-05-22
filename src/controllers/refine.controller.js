const { AllMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { getThinkingModal } = require("../utils/blocks/askAifredAnythingBlocks")

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function refineTextView({ ack, view, client, logger }) {
  try {
    const thinkingModal = getThinkingModal()
    await ack({ response_action: "update", view: thinkingModal })

    const values = view.state.values
    console.log(values)
    const text = values.text_input["rich_text_input-action"].rich_text_value.elements
    const refineStyle = values.style_selection.scope.selected_option.value
    const refineTone = values.tone_selection.tone.selected_option.value

    // TODO: store the refineStyle and refineTone for the current channel in db

    const pm = JSON.parse(view.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, refineStyle, refineTone })

    // await client.views.update({ external_id: thinkingModal.external_id, view: })
  } catch (error) {
    logger.warn("refineTextView - Error: ", error)
  }
}

module.exports = { refineTextView }

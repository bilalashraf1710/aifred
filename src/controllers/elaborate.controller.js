const { AllMiddlewareArgs, SlackViewMiddlewareArgs } = require("@slack/bolt")
const { elaborateMiddleSections } = require("../utils/blocks/askAnything/elaborateBlocks")
const { getAskAifredAnswerModal } = require("../utils/blocks/askAifredAnythingBlocks")

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function elaborateOptionsView({ ack, view, client, logger }) {
  try {
    await ack()

    const option = view.state.values["7Kkka"].selection_action.selected_option.value

    const pm = JSON.parse(view.private_metadata)
    const private_metadata = JSON.stringify({ ...pm, elaborateOption: option })

    const elaborate = {
      title: "Voilà, My Explanation",
      header: "Elaborated Text",
      description: "This is the elaborated text, I hope that it helps you understand better.",
    }

    const view = getAskAifredAnswerModal([], private_metadata, "elaborate")

    // const view =
    // await client.views.update({ external_id: view.external_id, view: })
  } catch (error) {
    logger.warn("optionsView - Error: ", error)
  }
}

module.exports = { optionsView: elaborateOptionsView }

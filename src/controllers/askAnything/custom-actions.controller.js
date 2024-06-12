const { performCommonExecution, getCustomActionsModal } = require(".")
const { actionRepository } = require("../../repositories/action.repository")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const SentryService = require("../../services/sentry.service")
const { createRichText } = require("../../utils/askAifredAnything")
const { getCustomActionResultModal } = require("../../utils/blocks/askAnything/customActionsBlocks")
const { getActionView } = require("../../utils/blocks/homeBlocks")
const requireText = require("require-text")
const customActionPrompt = requireText("../../assets/prompts/ask/customActionPrompt.txt", require)
const Mixpanel = require("../../services/mixpanel.service")

const createNewAction = async ({ ack, body, client }) => {
  try {
    await ack()
    Mixpanel.track("action - custom action - create new action", { message: "Create new action button clicked " })
    SentryService.captureEventWrapper({
      message: "Create new action button clicked ",
      section: "action - custom action - create new action",
      userId: body.user.id,
    })
    const external_id = body.view.external_id
    const view = getActionView()

    Mixpanel.track("navigating to create action modal")
    SentryService.captureMessage("navigating to create action modal")
    await client.views.update({ external_id, view })
  } catch (e) {
    console.log("\n\n Error Occurred - aaa - createNewAction: ", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa - createNewAction:   ${e}` })
    SentryService.captureException("Error Occurred - aaa - createNewAction: ", error)
  }
}

const goBackFromCustomActionResult = async ({ ack, body, client }) => {
  try {
    await ack()
    Mixpanel.track("action - custom actions - go back", { message: "Going back to adjust options" })
    SentryService.captureEventWrapper({
      message: "Going back to adjust options",
      section: "action - custom actions - go back",
      userId: body.user.id,
    })
    const pm = JSON.parse(body.view.private_metadata)
    const view = await getCustomActionsModal(body.user.id, body.view.private_metadata, pm.customActionId)

    Mixpanel.track("navigating to customs action listing modal")
    SentryService.captureMessage("navigating to customs action listing modal")
    await client.views.update({ external_id: body.view.external_id, view })
  } catch (e) {
    console.log("\n\n Error Occurred - aaa - goBackFromCustomActionResult: ", e)
    Mixpanel.track("Error", { message: `Error Occurred - aaa - goBackFromCustomActionResult:  ${e}` })
    SentryService.captureException("Error Occurred - aaa - goBackFromCustomActionResult:", e)
  }
}

const getCustomActionResult = async ({ ack, view, body, client, context }) => {
  try {
    Mixpanel.track("view - custom actions - result", { message: "Processing data to show result" })
    SentryService.captureEventWrapper({
      message: "Processing data to show result",
      section: "view - custom actions - result",
      userId: body.user.id,
    })
    const pm = JSON.parse(view.private_metadata)

    const { channelName, external_id } = await performCommonExecution({
      ack,
      client,
      token: context.userToken,
      userId: body.user.id,
      pm,
      metaPayload: { messageContext: pm.messageContext || "" },
    })

    const actionId = view.state.values.custom_action_list.list_actions.selected_option.value
    pm.customActionId = actionId

    const private_metadata = JSON.stringify(pm)

    const result = await getMessagesFromContext({ client, token: context.userToken, private_metadata: pm })
    let elements
    if (!result) {
      const message = getEmptyMessageFromContext(pm.messageContext)
      elements = [createRichText(message)]
    } else {
      const action = await actionRepository.get({ id: actionId, userId: body.user.id })
      const prompt = action?.prompt
      let messages = result.flat(2)
      const response = await invokeAgainstTarget(customActionPrompt, { context: messages, input: prompt })
      //     response = await replaceIdsWithNames(response, client)

      elements = response.split("\n").map((res) => createRichText(`${res}\n`)) ?? []
    }

    const updatedView = getCustomActionResultModal(elements, private_metadata, pm.selectedOption, channelName)

    Mixpanel.track("navigating to custom action result modal")
    SentryService.captureMessage("navigating to custom action result modal")
    await client.views.update({ external_id, view: updatedView })
  } catch (e) {
    console.log("\n\n  Error Occurred - aaa -  getCustomActionResult: ", e)
    Mixpanel.track("Error", { message: ` Error Occurred - aaa -  getCustomActionResult:  ${e}` })
    SentryService.captureException(" Error Occurred - aaa -  getCustomActionResult: ", e)
  }
}

module.exports = { createNewAction, getCustomActionResult, goBackFromCustomActionResult }

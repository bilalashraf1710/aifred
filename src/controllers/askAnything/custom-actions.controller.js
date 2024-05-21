const { aaaMetaRepository } = require("../../repositories/aaa-meta.repository")
const { actionRepository } = require("../../repositories/action.repository")
const { invokeAgainstTarget } = require("../../services/langChain")
const { getMessagesFromContext, getEmptyMessageFromContext } = require("../../services/message.service")
const { createZeroMessageSection } = require("../../utils/askAifredAnything")
const { getAskAnythingModal, getThinkingModal, getAskAifredAnswerModal } = require("../../utils/blocks/askAifredAnythingBlocks")
const { getActionView } = require("../../utils/blocks/homeBlocks")

const createNewAction = async ({ ack, body, client }) => {
  try {
    await ack()

    const external_id = body.view.external_id
    const view = getActionView()
    await client.views.update({ external_id, view })
  } catch (e) {
    console.log("ERROR - createNewAction: ", e)
  }
}

const backToMainScreen = async ({ ack, body, client }) => {
  try {
    await ack()

    const external_id = body.view.external_id
    const view = getAskAnythingModal({ private_metadata: body?.view?.private_metadata || "" })
    await client.views.update({ external_id, view })
  } catch (e) {
    console.log("ERROR - backToMainScreen: ", e)
  }
}

const getCustomActionResult = async ({ ack, view, body, client, context }) => {
  const thinkingView = getThinkingModal()
  await ack({ response_action: "update", view: thinkingView })

  const actionId = view.state.values.custom_action_list.list_actions.selected_option.value

  const private_metadata = view.private_metadata
  const pm = JSON.parse(view.private_metadata)

  const result = await getMessagesFromContext({ client, token: context.userToken, private_metadata: pm })
  let elements
  if (!result) {
    const message = getEmptyMessageFromContext(pm.messageContext)
    elements = [createZeroMessageSection(message)]
  } else {
    const action = await actionRepository.get({ id: actionId, userId: body.user.id })
    const prompt = action?.prompt
    let messages = result.flat(2)
    const response = await invokeAgainstTarget({ text: "" }, messages, "CustomActions", prompt)
    elements = response.split("\n").map((res) => createZeroMessageSection(`${res}\n`)) ?? []
  }
  await aaaMetaRepository.update({ userId: body.user.id }, { messageContext: pm.messageContext || "" })

  const channelInfo = await client.conversations.info({ token: context.userToken, channel: pm.channel })
  const updatedView = getAskAifredAnswerModal(elements, private_metadata, pm.selectedOption, channelInfo.channel.name)
  await client.views.update({ external_id: thinkingView.external_id, view: updatedView })
}

module.exports = { customActions: { createNewAction, backToMainScreen, getCustomActionResult } }

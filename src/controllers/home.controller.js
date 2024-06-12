const { SlackActionMiddlewareArgs, SlackEventMiddlewareArgs, SlackViewMiddlewareArgs, AllMiddlewareArgs } = require("@slack/bolt")
const { WebClient } = require("@slack/web-api")
const {
  getHomeView,
  getActionView,
  getInstructionView,
  getDeleteInstructionView,
  getDeleteActionView,
  getActionBlocks,
  getInstructionBlocks,
} = require("../utils/blocks/homeBlocks")
const Mixpanel = require("../services/mixpanel.service")

const { removePrefix } = require("../utils/utils")
const { instructionRepository } = require("../repositories/instruction.repository")
const { actionRepository } = require("../repositories/action.repository")
const { userRepository } = require("../repositories/user.repository")
const { stripeService } = require("../services/stripe.service")
const { planRepository } = require("../repositories/plan.repository")
const SentryService = require("../services/sentry.service")

const ACTION_UPDATE = "home_action_update_"
const INSTRUCTION_UPDATE = "home_instruction_update_"

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function deleteCustomInstruction({ ack, view, context, client, logger }) {
  try {
    await ack()
    SentryService.captureEventWrapper({ message: "Delete Custom Instruction", section: "view", userId: context.userId })
    Mixpanel.track("view", { message: "Delete Custom Instruction" })

    const instructionId = removePrefix(view.callback_id, "home_delete_instruction_")

    await instructionRepository.delete({ id: instructionId, userId: context.userId })

    SentryService.captureMessage("Publishing home view after deleting custom instruction")
    Mixpanel.track("Publishing home view after deleting custom instruction")

    await publishHomeView(context.userId, client)
  } catch (e) {
    logger.warn("Home deleteCustomInstruction - Error: ", e)
    SentryService.captureException("Home deleteCustomInstruction - Error: ", e)
    Mixpanel.track("Error", { message: `Home deleteCustomInstruction - Error:   ${e}` })
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function deleteCustomAction({ ack, context, view, client, logger }) {
  try {
    await ack()
    SentryService.captureEventWrapper({
      message: "home - delete custom action",
      section: "view",
      userId: context.userId,
    })
    Mixpanel.track("view", { message: "home - delete custom action" })

    const actionId = removePrefix(view.callback_id, "home_delete_action_")

    await actionRepository.delete({ id: actionId, userId: context.userId })

    SentryService.captureMessage("Publishing home view after deleting custom action")
    Mixpanel.track("Publishing home view after deleting custom action")

    await publishHomeView(context.userId, client)
  } catch (e) {
    logger.warn("Home deleteCustomAction - Error", e)
    SentryService.captureException("Home deleteCustomAction - Error", e)
    Mixpanel.track("Error", { message: `Home deleteCustomAction - Error:   ${e}` })
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function handleEditOrDeleteInstruction({ ack, body, client, action, logger }) {
  try {
    await ack()
    SentryService.captureEventWrapper({ message: "Edit or Delete Custom Instruction clicked", section: "action", userId: body.user.id })
    Mixpanel.track("action", { message: "Edit or Delete Custom Instruction clicked" })

    const userId = body.user.id
    const instructionId = removePrefix(action.action_id, "home_edit_or_delete_instruction_")
    const option = action.selected_option.value

    const item = await instructionRepository.get({ userId, id: instructionId })

    let view
    if (option === "edit") view = getInstructionView(item.instruction, `${INSTRUCTION_UPDATE}${instructionId}`)
    else view = getDeleteInstructionView(`home_delete_instruction_${instructionId}`)

    SentryService.captureMessage("opening modal for editing or deleting custom instruction")
    Mixpanel.track("opening modal for editing or deleting custom instruction")
    await client.views.open({ trigger_id: body.trigger_id, view })
  } catch (e) {
    logger.warn("Home handleEditOrDeleteInstruction - Error: ", e)
    SentryService.captureException("Home handleEditOrDeleteInstruction - Error", e)
    Mixpanel.track("Error", { message: `Home handleEditOrDeleteInstruction - Error:   ${e}` })
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function handleEditOrDeleteAction({ ack, body, client, action, logger }) {
  try {
    await ack()
    SentryService.captureEventWrapper({ userId: body.user.id, section: "action", message: "Edit or Delete Custom Action button clicked" })
    Mixpanel.track("action", { message: "Edit or Delete Custom Action button clicked" })

    const actionId = removePrefix(action.action_id, "home_edit_or_delete_action_")
    const option = action.selected_option.value

    const item = await actionRepository.get({ userId: body.user.id, id: actionId })

    let view
    if (option === "edit") view = getActionView(item, `${ACTION_UPDATE}${actionId}`)
    else view = getDeleteActionView(`home_delete_action_${actionId}`, item.name)

    SentryService.captureMessage("opening modal for editing or deleting custom action")
    Mixpanel.track("opening modal for editing or deleting custom action")
    await client.views.open({ trigger_id: body.trigger_id, view })
  } catch (e) {
    logger.warn("Home handleEditOrDeleteAction - Error: ", e)
    SentryService.captureException("Home handleEditOrDeleteAction - Error:", e)
    Mixpanel.track("Error", { message: `Home handleEditOrDeleteAction - Error:   ${e}` })
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function handleAddInstructionOrAction({ ack, body, action, client, logger }) {
  try {
    await ack()
    SentryService.captureEventWrapper({ section: "action", message: "Add Custom Instruction or Custom Action ", userId: body.user.id })
    Mixpanel.track("action", { message: "Add Custom Instruction or Custom Action " })
    const option = action.selected_option.value
    const view = option === "add_custom_instruction" ? getInstructionView() : getActionView()

    SentryService.captureMessage("opening modal for adding new custom instruction or custom action")
    Mixpanel.track("opening modal for adding new custom instruction or custom action")
    await client.views.open({ trigger_id: body.trigger_id, view })
  } catch (e) {
    logger.warn("Home handleAddInstructionOrAction - Error: ", e)
    SentryService.captureException("Home handleAddInstructionOrAction - Error", e)
    Mixpanel.track("Error", { message: `Home handleAddInstructionOrAction - Error:   ${e}` })
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function saveInstruction({ ack, view, context, client, logger }) {
  try {
    await ack()
    SentryService.captureEventWrapper({ message: "Save Custom Instruction", section: "view", userId: context.userId })
    Mixpanel.track("view", { message: "Save Custom Instruction" })
    const instruction = view.state.values.instructions_input.instructions_input_action.value.trim()

    await instructionRepository.put({ userId: context.userId, instruction })

    SentryService.captureMessage("publishing new home view after saving custom instructions")
    Mixpanel.track("publishing new home view after saving custom instructions")
    await publishHomeView(context.userId, client)
  } catch (e) {
    logger.warn("Home saveInstruction - Error: ", e)
    SentryService.captureException("Home saveInstruction - Error", e)
    Mixpanel.track("Error", { message: `Home saveInstruction - Error:   ${e}` })
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function saveAction({ ack, body, context, client, logger }) {
  try {
    await ack()
    SentryService.captureEventWrapper({ userId: body.user.id, section: "view", message: "save custom action" })
    Mixpanel.track("view", { message: "save custom action" })
    const actionData = body.view.state.values
    const name = actionData.name_input.name_input_action.value?.trim()
    const description = actionData.short_description_input.short_description_input_action.value?.trim()
    const prompt = actionData.instructions_input.plain_text_input_action.value?.trim()
    const outputFormat = actionData.output_format.format_input.value?.trim()

    await actionRepository.put({ userId: context.userId, name, description, prompt, outputFormat })

    SentryService.captureMessage("publishing new home view after saving custom action")
    Mixpanel.track("publishing new home view after saving custom action")
    await publishHomeView(context.userId, client)
  } catch (e) {
    logger.warn("home - saveAction - Error: ", e)
    SentryService.captureException("home - saveAction - Error: ", e)
    Mixpanel.track("Error", { message: `home - saveAction - Error:  ${e}` })
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function updateInstruction({ ack, view, context, client, logger }) {
  try {
    await ack()
    SentryService.captureEventWrapper({ message: "Home - Update Custom Instruction", section: "view", userId: context.userId })
    Mixpanel.track("view", { message: "Home - Update Custom Instruction" })

    const instructionId = removePrefix(view.callback_id, INSTRUCTION_UPDATE)
    const instruction = view.state.values.instructions_input.instructions_input_action.value.trim()

    await instructionRepository.update({ id: instructionId, userId: context.userId }, { instruction })

    SentryService.captureMessage("publishing new home view after updating custom instructions")
    Mixpanel.track("publishing new home view after updating custom instructions")
    await publishHomeView(context.userId, client)
  } catch (e) {
    logger.warn("Home updateInstruction - Error: ", e)
    SentryService.captureException("Home updateInstruction - Error:", e)
    Mixpanel.track("Error", { message: `Home updateInstruction - Error:  ${e}` })
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function updateAction({ ack, view, context, client, logger }) {
  try {
    await ack()
    SentryService.captureEventWrapper({ message: "Home - update custom action", section: "view", userId: context.userId })
    Mixpanel.track("view", { message: "Home - update custom action" })
    const actionId = removePrefix(view.callback_id, ACTION_UPDATE)
    const actionData = view.state.values

    const name = actionData.name_input.name_input_action.value.trim()
    const description = actionData.short_description_input.short_description_input_action.value.trim()
    const prompt = actionData.instructions_input.plain_text_input_action.value.trim()
    const outputFormat = actionData.output_format.format_input.value.trim()

    await actionRepository.update({ id: actionId, userId: context.userId }, { name, description, prompt, outputFormat })

    SentryService.captureMessage("publishing new home view after updating custom action")
    Mixpanel.track("publishing new home view after updating custom action")
    await publishHomeView(context.userId, client)
  } catch (e) {
    logger.info("Home updateAction - Error: ", e)
    SentryService.captureException("Home updateAction - Error:", e)
    Mixpanel.track("Error", { message: `Home updateAction - Error:  ${e}` })
  }
}

/**
 * @param {SlackEventMiddlewareArgs & AllMiddlewareArgs} event
 */
async function handleHomeOpen({ client, context, logger }) {
  try {
    logger.info("Home Opened")
    SentryService.captureEventWrapper({ message: "Home Page Open", section: "event", userId: context.userId })
    Mixpanel.track("event", { message: "Home Page Open" })

    SentryService.captureMessage("publishing new home view")
    Mixpanel.track("publishing new home view")
    await publishHomeView(context.userId, client)
  } catch (e) {
    logger.warn("Home handleHomeOpen - Error: ", e)
    SentryService.captureException("Home handleHomeOpen - Error:", e)
    Mixpanel.track("Error", { message: `Home handleHomeOpen - Error:  ${e}` })
  }
}
/**
 * @param {string} userId
 * @param {WebClient} client
 */
async function publishHomeView(userId, client) {
  const [user, plans, actions, instructions] = await Promise.all([
    userRepository.get({ id: userId }),
    planRepository.query({ userId }),
    actionRepository.query({ userId }),
    instructionRepository.query({ userId }),
  ])
  actions.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

  const actionBlocks = getActionBlocks(actions)
  const instructionBlocks = getInstructionBlocks(instructions)

  const session = await stripeService.createBillingSession(user.stripeId)

  const view = getHomeView(session.url, plans[0], actionBlocks, instructionBlocks)
  await client.views.publish({ user_id: userId, view })
}

module.exports = {
  deleteCustomInstruction,
  deleteCustomAction,
  updateInstruction,
  handleEditOrDeleteInstruction,
  handleEditOrDeleteAction,
  handleAddInstructionOrAction,
  saveInstruction,
  saveAction,
  updateAction,
  handleHomeOpen,
}

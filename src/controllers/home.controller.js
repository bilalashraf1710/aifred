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

const { removePrefix } = require("../utils/utils")
const { instructionRepository } = require("../repositories/instruction.repository")
const { actionRepository } = require("../repositories/action.repository")
const { stripeService } = require("../services/stripe.service")
const { planRepository } = require("../repositories/plan.repository")
const { teamRepository } = require("../repositories/team.repository")
const { authMiddlewareExecution } = require("../middleware/authMiddleware")
const { LOGGER_INVOKER, LOGGER_ACTION } = require("../utils/enums/customLogger.enum")
const { customLogger } = require("../services/customLogger.service")

const ACTION_UPDATE = "home_action_update_"
const INSTRUCTION_UPDATE = "home_instruction_update_"

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function deleteCustomInstruction({ ack, view, context, client, logger }) {
  try {
    await ack()
    const { userId, teamId } = context

    logger.logEvent({
      event: "alfredDefineCustomInstruction",
      teamId,
      distinct_id: userId,
      functionName: "deleteCustomInstruction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.DELETE_CONFIRMED,
    })
    logger.info("", {
      message: "Delete Custom Instruction",
      section: "view",
      userId,
    })

    const instructionId = removePrefix(view.callback_id, "home_delete_instruction_")

    await instructionRepository.delete({ id: instructionId, userId })

    await publishHomeView(teamId, userId, client)
    logger.info("", {
      message: "Publishing home view after deleting custom instruction",
    })

    logger.logEvent({
      event: "alfredDefineCustomInstruction",
      teamId,
      distinct_id: userId,
      functionName: "deleteCustomInstruction",
      invoker: LOGGER_INVOKER.HOME_TAB,
      action: LOGGER_ACTION.DELETED,
    })
  } catch (e) {
    logger.error("Home deleteCustomInstruction - Error: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function deleteCustomAction({ ack, context, view, client, logger }) {
  try {
    await ack()
    const { userId, teamId } = context

    logger.logEvent({
      event: "alfredDefineCustomAction",
      teamId,
      distinct_id: userId,
      functionName: "deleteCustomAction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.DELETE_CONFIRMED,
    })

    logger.info("", {
      message: "home - delete custom action",
      section: "view",
      userId,
    })

    const actionId = removePrefix(view.callback_id, "home_delete_action_")

    await actionRepository.delete({ id: actionId, userId })

    await publishHomeView(teamId, userId, client)
    logger.info("", {
      message: "Publishing home view after deleting custom action",
    })

    logger.logEvent({
      event: "alfredDefineCustomAction",
      teamId,
      distinct_id: userId,
      functionName: "deleteCustomAction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.DELETED,
    })
  } catch (e) {
    logger.error("Home deleteCustomAction - Error", e)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function handleEditOrDeleteInstruction({ ack, body, client, action, logger, context }) {
  try {
    await ack()

    const { userId, teamId } = context
    logger.info("", { message: "Edit or Delete Custom Instruction clicked", section: "action", userId })

    const instructionId = removePrefix(action.action_id, "home_edit_or_delete_instruction_")
    const option = action.selected_option.value

    const item = await instructionRepository.get({ userId, id: instructionId })
    const isEdit = option === "edit"
    let view
    if (isEdit) view = getInstructionView(item.instruction, `${INSTRUCTION_UPDATE}${instructionId}`)
    else view = getDeleteInstructionView(`home_delete_instruction_${instructionId}`)

    logger.info("", { message: "opening modal for editing or deleting custom instruction" })

    await client.views.open({ trigger_id: body.trigger_id, view })

    logger.logEvent({
      event: "alfredDefineCustomInstruction",
      teamId,
      distinct_id: userId,
      functionName: "handleEditOrDeleteInstruction",
      invoker: LOGGER_INVOKER.HOME_TAB,
      action: isEdit ? LOGGER_ACTION.EDIT : LOGGER_ACTION.DELETE,
    })
  } catch (e) {
    logger.error("Home handleEditOrDeleteInstruction - Error: ", e)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function handleEditOrDeleteAction({ ack, body, client, action, logger, context }) {
  try {
    await ack()
    const { userId, teamId } = context
    logger.info("", { userId, section: "action", message: "Edit or Delete Custom Action button clicked" })

    const actionId = removePrefix(action.action_id, "home_edit_or_delete_action_")
    const option = action.selected_option.value

    const item = await actionRepository.get({ userId, id: actionId })

    let view
    const isEdit = option === "edit"
    if (isEdit) view = getActionView(item, `${ACTION_UPDATE}${actionId}`)
    else view = getDeleteActionView(`home_delete_action_${actionId}`, item.name)

    logger.info("", { message: "opening modal for editing or deleting custom action" })

    await client.views.open({ trigger_id: body.trigger_id, view })

    logger.logEvent({
      event: "alfredDefineCustomAction",
      teamId,
      distinct_id: userId,
      functionName: "handleEditOrDeleteAction",
      invoker: LOGGER_INVOKER.HOME_TAB,
      action: isEdit ? LOGGER_ACTION.EDIT : LOGGER_ACTION.DELETE,
    })
  } catch (e) {
    logger.error("Home handleEditOrDeleteAction - Error: ", e)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function handleAddInstructionOrAction({ ack, body, action, client, logger, context }) {
  try {
    await ack()
    const { userId, teamId } = context
    logger.info("", { section: "action", message: "Add Custom Instruction or Custom Action ", userId })

    const option = action.selected_option.value
    const isInstruction = option === "add_custom_instruction"
    const view = isInstruction ? getInstructionView() : getActionView()

    logger.info("", { message: "opening modal for adding new custom instruction or custom action" })

    await client.views.open({ trigger_id: body.trigger_id, view })

    logger.logEvent({
      event: isInstruction ? "alfredDefineCustomInstruction" : "alfredDefineCustomAction",
      teamId,
      distinct_id: userId,
      functionName: "handleAddInstructionOrAction",
      invoker: LOGGER_INVOKER.HOME_TAB,
      action: LOGGER_ACTION.ADD,
    })
  } catch (e) {
    logger.error("Home handleAddInstructionOrAction - Error: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function saveInstruction({ ack, view, context, client, logger }) {
  try {
    await ack()
    const { userId, teamId } = context

    logger.logEvent({
      event: "alfredDefineCustomInstruction",
      teamId,
      distinct_id: userId,
      functionName: "saveInstruction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.SAVE,
    })

    logger.info("", { message: "Save Custom Instruction", section: "view", userId })

    const instruction = view.state.values.instructions_input.instructions_input_action.value.trim()

    await instructionRepository.put({ userId, instruction })

    await publishHomeView(teamId, userId, client)
    logger.info("", { message: "publishing new home view after saving custom instructions" })

    logger.logEvent({
      event: "alfredDefineCustomInstruction",
      teamId,
      distinct_id: userId,
      functionName: "saveInstruction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.SAVED,
    })
  } catch (e) {
    logger.error("Home saveInstruction - Error: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function saveAction({ ack, body, context, client, logger }) {
  try {
    await ack()
    const { userId, teamId } = context

    logger.info("", { userId, section: "view", message: "save custom action" })

    const actionData = body.view.state.values
    const name = actionData.name_input.name_input_action.value?.trim()
    const description = actionData.short_description_input.short_description_input_action?.value?.trim() || ""
    const prompt = actionData.instructions_input.plain_text_input_action.value?.trim()
    const outputFormat = actionData.output_format.format_input?.value?.trim() || ""

    logger.logEvent({
      event: "alfredDefineCustomAction",
      teamId,
      distinct_id: userId,
      functionName: "saveAction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.SAVE,
      params: { name, description, prompt, outputFormat },
    })

    await actionRepository.put({ userId, name, description, prompt, outputFormat })

    await publishHomeView(teamId, userId, client)
    logger.info("", { message: "publishing new home view after saving custom action" })

    logger.logEvent({
      event: "alfredDefineCustomAction",
      teamId,
      distinct_id: userId,
      functionName: "saveAction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.SAVED,
      params: { name, description, prompt, outputFormat },
    })
  } catch (e) {
    logger.error("home - saveAction - Error: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function updateInstruction({ ack, view, context, client, logger }) {
  try {
    await ack()
    const { userId, teamId } = context

    logger.logEvent({
      event: "alfredDefineCustomInstruction",
      teamId,
      distinct_id: userId,
      functionName: "updateInstruction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.UPDATE,
    })

    logger.info("", { message: "Home - Update Custom Instruction", section: "view", userId })

    const instructionId = removePrefix(view.callback_id, INSTRUCTION_UPDATE)
    const instruction = view.state.values.instructions_input?.instructions_input_action.value?.trim()

    await instructionRepository.update({ id: instructionId, userId }, { instruction })

    await publishHomeView(teamId, userId, client)
    logger.info("", { message: "publishing new home view after updating custom instructions" })

    logger.logEvent({
      event: "alfredDefineCustomInstruction",
      teamId,
      distinct_id: userId,
      functionName: "updateInstruction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.UPDATED,
    })
  } catch (e) {
    logger.error("Home updateInstruction - Error: ", e)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function updateAction({ ack, view, context, client, logger }) {
  try {
    await ack()
    const { userId, teamId } = context

    logger.info("", { message: "Home - update custom action", section: "view", userId })

    const actionData = view.state.values
    const actionId = removePrefix(view.callback_id, ACTION_UPDATE)
    const name = actionData.name_input.name_input_action.value?.trim()
    const description = actionData.short_description_input.short_description_input_action.value?.trim() || ""
    const prompt = actionData.instructions_input.plain_text_input_action.value?.trim()
    const outputFormat = actionData.output_format.format_input.value?.trim() || ""

    logger.logEvent({
      event: "alfredDefineCustomAction",
      teamId,
      distinct_id: userId,
      functionName: "updateAction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.UPDATE,
      params: { name, description, prompt, outputFormat },
    })

    await actionRepository.update({ id: actionId, userId }, { name, description, prompt, outputFormat })

    await publishHomeView(teamId, userId, client)
    logger.info("", { message: "publishing new home view after updating custom action" })

    logger.logEvent({
      event: "alfredDefineCustomAction",
      teamId,
      distinct_id: userId,
      functionName: "updateAction",
      invoker: LOGGER_INVOKER.MODAL,
      action: LOGGER_ACTION.UPDATED,
      params: { id: actionId, name, description, prompt, outputFormat },
    })
  } catch (e) {
    logger.error("Home updateAction - Error: ", e)
  }
}

/**
 * @param {SlackEventMiddlewareArgs & AllMiddlewareArgs} event
 */
async function handleHomeOpen({ client, context, logger }) {
  try {
    const { userId, teamId } = context
    logger.info("", { message: "Home Opened - publishing new home view", section: "event", userId })

    await publishHomeView(teamId, userId, client)
  } catch (e) {
    logger.error("Home handleHomeOpen - Error: ", e)
  }
}

/**
 * @param {string} userId
 * @param {WebClient} client
 */
async function publishHomeView(teamId, userId, client) {
  const [team, plans, actions, instructions] = await Promise.all([
    teamRepository.get({ id: teamId }),
    planRepository.query({ userId: teamId }), //TODO teamId
    actionRepository.query({ userId }),
    instructionRepository.query({ userId }),
  ])
  actions.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

  const actionBlocks = getActionBlocks(actions)
  const instructionBlocks = getInstructionBlocks(instructions)

  const session = await stripeService.createBillingSession(team.stripeId)

  const isAuthorized = await authMiddlewareExecution(teamId, userId, true)
  const view = getHomeView(session.url, plans[0], actionBlocks, instructionBlocks, isAuthorized)
  await client.views.publish({ user_id: userId, view })

  customLogger.logEvent({
    event: "alfredHomeTab",
    teamId,
    distinct_id: userId,
    functionName: "publishHomeView",
    invoker: LOGGER_INVOKER.HOME_TAB,
    action: LOGGER_ACTION.CLICK,
    params: {
      name: plans[0]?.name,
      status: plans[0]?.status,
      interactions: plans[0]?.interactions,
      interactionsLeft: plans[0]?.interactionsLeft,
    },
  })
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
  publishHomeView,
}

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
    const instructionId = removePrefix(view.callback_id, "home_delete_instruction_")

    await instructionRepository.delete({ id: instructionId, userId: context.userId })
    await publishHomeView(context.userId, client)
  } catch (error) {
    logger.warn("Home deleteCustomInstruction - Error: ", error)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function deleteCustomAction({ ack, context, view, client, logger }) {
  try {
    await ack()
    const actionId = removePrefix(view.callback_id, "home_delete_action_")

    await actionRepository.delete({ id: actionId, userId: context.userId })
    await publishHomeView(context.userId, client)
  } catch (error) {
    logger.warn("Home deleteCustomAction - Error", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function handleEditOrDeleteInstruction({ ack, body, client, action, logger }) {
  try {
    await ack()

    const userId = body.user.id
    const instructionId = removePrefix(action.action_id, "home_edit_or_delete_instruction_")
    const option = action.selected_option.value

    const item = await instructionRepository.get({ userId, id: instructionId })

    let view
    if (option === "edit") view = getInstructionView(item.instruction, `${INSTRUCTION_UPDATE}${instructionId}`)
    else view = getDeleteInstructionView(`home_delete_instruction_${instructionId}`)

    await client.views.open({ trigger_id: body.trigger_id, view })
  } catch (error) {
    logger.warn("Home handleEditOrDeleteInstruction - Error: ", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function handleEditOrDeleteAction({ ack, body, client, action, logger }) {
  try {
    await ack()

    const actionId = removePrefix(action.action_id, "home_edit_or_delete_action_")
    const option = action.selected_option.value

    const item = await actionRepository.get({ userId: body.user.id, id: actionId })

    let view
    if (option === "edit") view = getActionView(item, `${ACTION_UPDATE}${actionId}`)
    else view = getDeleteActionView(`home_delete_action_${actionId}`, item.name)

    await client.views.open({ trigger_id: body.trigger_id, view })
  } catch (error) {
    logger.warn("Home handleEditOrDeleteAction - Error: ", error)
  }
}

/**
 * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
 */
async function handleAddInstructionOrAction({ ack, body, action, client, logger }) {
  try {
    await ack()

    const option = action.selected_option.value
    const view = option === "add_custom_instruction" ? getInstructionView() : getActionView()

    await client.views.open({ trigger_id: body.trigger_id, view })
  } catch (error) {
    logger.warn("Home handleAddInstructionOrAction - Error: ", error)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function saveInstruction({ ack, view, context, client, logger }) {
  try {
    await ack()
    const instruction = view.state.values.instructions_input.instructions_input_action.value.trim()

    await instructionRepository.put({ userId: context.userId, instruction })
    await publishHomeView(context.userId, client)
  } catch (error) {
    logger.warn("Home saveInstruction - Error: ", error)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function saveAction({ ack, body, context, client, logger }) {
  try {
    await ack()

    const actionData = body.view.state.values
    const name = actionData.name_input.name_input_action.value?.trim()
    const description = actionData.short_description_input.short_description_input_action.value?.trim()
    const prompt = actionData.instructions_input.plain_text_input_action.value?.trim()
    const outputFormat = actionData.output_format.format_input.value?.trim()

    await actionRepository.put({ userId: context.userId, name, description, prompt, outputFormat })
    await publishHomeView(context.userId, client)
  } catch (error) {
    logger.warn("saveAction - Error: ", error)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function updateInstruction({ ack, view, context, client, logger }) {
  try {
    await ack()

    const instructionId = removePrefix(view.callback_id, INSTRUCTION_UPDATE)
    const instruction = view.state.values.instructions_input.instructions_input_action.value.trim()

    await instructionRepository.update({ id: instructionId, userId: context.userId }, { instruction })
    await publishHomeView(context.userId, client)
  } catch (error) {
    logger.warn("Home updateInstruction - Error: ", error)
  }
}

/**
 * @param {SlackViewMiddlewareArgs & AllMiddlewareArgs} view
 */
async function updateAction({ ack, view, context, client, logger }) {
  try {
    await ack()

    const actionId = removePrefix(view.callback_id, ACTION_UPDATE)
    const actionData = view.state.values

    const name = actionData.name_input.name_input_action.value.trim()
    const description = actionData.short_description_input.short_description_input_action.value.trim()
    const prompt = actionData.instructions_input.plain_text_input_action.value.trim()
    const outputFormat = actionData.output_format.format_input.value.trim()

    await actionRepository.update({ id: actionId, userId: context.userId }, { name, description, prompt, outputFormat })
    await publishHomeView(context.userId, client)
  } catch (error) {
    logger.info("Home updateAction - Error: ", error)
  }
}

/**
 * @param {SlackEventMiddlewareArgs & AllMiddlewareArgs} event
 */
async function handleHomeOpen({ client, context, logger }) {
  try {
    SentryService.captureMessage("Home Page Open")
    logger.info("Home Opened")

    await publishHomeView(context.userId, client)
  } catch (error) {
    logger.warn("Home handleHomeOpen - Error: ", error)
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

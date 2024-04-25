const stripe = require("stripe")(
  "sk_test_51OcgNgHhmESxggs61PoqFwiOmOjsQhiD46ARYXudVqf3EhE33nEDDI4at6qFhow4wAQnWbU2iZA55yxbFse2OywR00PnRyuWqy"
)
const { randomUUID } = require("crypto")
const {
  getHomeView,
  getActionView,
  getInstructionView,
  getDeleteInstructionView,
  getDeleteActionView,
} = require("../utils/blocks/homeBlock")
const { removePrefix } = require("../utils/helper")
const { dynamoDB } = require("../services/dynamo.service")

const ACTION_UPDATE = "home_action_update_"
const INSTRUCTION_UPDATE = "home_instruction_update_"

const deleteCustomInstruction = async ({ ack, body, view }) => {
  await ack()
  const actionId = removePrefix(view.callback_id, "home_delete_instruction_")

  await dynamoDB.deleteItem(process.env.DYNAMO_CUSTOM_INSTRUCTION_TABLE, { id: actionId, userId: body.user.id })
  return
}

const deleteCustomAction = async ({ ack, body, view }) => {
  await ack()
  const actionId = removePrefix(view.callback_id, "home_delete_action_")
  await dynamoDB.deleteItem(process.env.DYNAMO_CUSTOM_ACTION_TABLE, { id: actionId, userId: body.user.id })
  return
}

const handleEditOrDeleteInstruction = async ({ ack, body, client, action }) => {
  await ack()
  const instructionId = removePrefix(action.action_id, "home_edit_or_delete_instruction_")
  const dbInstruction = await dynamoDB.getItem(process.env.DYNAMO_CUSTOM_INSTRUCTION_TABLE, { userId: body.user.id, id: instructionId })
  // TODO: edit
  if (action.selected_option.value === "edit") {
    const view = getInstructionView(dbInstruction.Item.instruction, INSTRUCTION_UPDATE + instructionId)
    await client.views.open({ trigger_id: body.trigger_id, view })
  }

  // TODO: delete
  if (action.selected_option.value === "delete") {
    const view = getDeleteInstructionView(`home_delete_instruction_${instructionId}`)
    await client.views.open({ trigger_id: body.trigger_id, view })
  }
}

const handleEditOrDeleteAction = async ({ ack, body, client, action }) => {
  const actionId = removePrefix(action.action_id, "home_edit_or_delete_action_")
  const dbAction = await dynamoDB.getItem(process.env.DYNAMO_CUSTOM_ACTION_TABLE, { userId: body.user.id, id: actionId })
  // TODO: edit
  if (action.selected_option.value === "edit") {
    const view = getActionView(dbAction.Item.name, dbAction.Item.description, dbAction.Item.prompt, ACTION_UPDATE + actionId)
    await client.views.open({ trigger_id: body.trigger_id, view })
  }

  // TODO: delete
  if (action.selected_option.value === "delete") {
    const view = getDeleteActionView(`home_delete_action_${actionId}`)
    await client.views.open({ trigger_id: body.trigger_id, view })
  }
  await ack()
}

const handleAddInstructionOrAction = async ({ ack, body, client, action }) => {
  await ack()

  if (action.selected_option.value === "add_custom_instruction") {
    client.views.open({ trigger_id: body.trigger_id, view: getInstructionView() })
  }
  if (action.selected_option.value === "add_custom_action") {
    client.views.open({ trigger_id: body.trigger_id, view: getActionView() })
  }
}

const saveInstruction = async ({ ack, view, body }) => {
  await ack()

  const instruction = view.state.values.instructions_input.instructions_input_action.value.trim()
  await dynamoDB.putItem(process.env.DYNAMO_CUSTOM_INSTRUCTION_TABLE, { id: randomUUID(), userId: body.user.id, instruction })
  return
}

const saveAction = async ({ ack, body, context }) => {
  await ack()

  const actionData = body.view.state.values
  const name = actionData.name_input.name_input_action.value.trim()
  const description = `${actionData.short_description_input.short_description_input_action.value.trim()}`
  const prompt = actionData.instructions_input.plain_text_input_action.value.trim()
  await dynamoDB.putItem(process.env.DYNAMO_CUSTOM_ACTION_TABLE, {
    userId: context.userId,
    id: randomUUID(),
    name,
    description,
    prompt,
  })
  return
}

const updateInstruction = async ({ ack, body, view }) => {
  await ack()

  const instruction = `${body.view.state.values.instructions_input.instructions_input_action.value.trim()}`
  const instructionId = removePrefix(view.callback_id, INSTRUCTION_UPDATE)
  await dynamoDB.updateItem(process.env.DYNAMO_CUSTOM_INSTRUCTION_TABLE, { id: instructionId, userId: body.user.id }, { instruction })
  return
}

const updateAction = async ({ ack, body, view }) => {
  await ack()
  const actionData = body.view.state.values
  const name = actionData.name_input.name_input_action.value.trim()
  const description = `${actionData.short_description_input.short_description_input_action.value.trim()}`
  const prompt = actionData.instructions_input.plain_text_input_action.value.trim()
  const actionId = removePrefix(view.callback_id, ACTION_UPDATE)
  await dynamoDB.updateItem(process.env.DYNAMO_CUSTOM_ACTION_TABLE, { id: actionId, userId: body.user.id }, { name, description, prompt })
  return
}

const handleHomeOpen = async ({ client, context, event }) => {
  const homeView = {
    type: "home",
    blocks: [{ type: "header", text: { type: "plain_text", text: "Loading...", emoji: true } }],
  }
  await client.views.publish({ user_id: event.user, view: homeView })

  const userInfo = await client.users.info({ user: event.user, token: context.userToken })
  const profile = userInfo.user?.profile

  let customer = await stripe.customers.list({ email: profile?.email })
  if (customer.data.length) {
    //customer already created
    customer = customer.data[0]
  } else {
    //create customer
    customer = await stripe.customers.create({ name: profile.real_name, email: profile.email })
    const product = await stripe.products.retrieve(process.env.STRIPE_STARTER_PRODUCT_ID)

    await stripe.subscriptions.create({
      customer: customer.id,
      metadata: { user: event.user },
      trial_period_days: process.env.STRIPE_FREE_TRIAL_DAYS,
      items: [{ price: "price_1P87y7HhmESxggs6ILVZmNus" }],
    })
    const today = new Date()
    let year = today.getFullYear()
    let month = String(today.getMonth() + 1).padStart(2, "0") // Months are zero-indexed
    let day = String(today.getDate()).padStart(2, "0")

    const billingStartDate = `${year}-${month}-${day}`

    const numberOfDaysToAdd = process.env.STRIPE_FREE_TRIAL_DAYS
    today.setDate(today.getDate() + numberOfDaysToAdd)

    year = today.getFullYear()
    month = String(today.getMonth() + 1).padStart(2, "0") // Months are zero-indexed
    day = String(today.getDate()).padStart(2, "0")

    const nextRenewal = `${year}-${month}-${day}`

    // await dynamoDB.putItem(process.env.DYNAMO_PAYMENT_TABLE, {
    //   userId: event.user,
    //   id: randomUUID(),
    //   email: profile.email,
    //   // store customer id as well
    //   interactions: product.metadata.credits,
    //   interactionsLeft: product.metadata.credits,
    //     plan, product.name.toUpperCase()
    //   billingStartDate ,
    // nextRenewal0,
    // })
  }

  const session1 = await stripe.billingPortal.sessions.create({
    customer: customer.id,
    return_url: "https://google.com/",
  })
  const stripeUrl = session1.url
  const customActions = await dynamoDB.query(process.env.DYNAMO_CUSTOM_ACTION_TABLE, {
    userId: event.user,
  })

  const actionBlockKit = customActions.Items.map((i) => {
    const action_id = `home_edit_or_delete_action_${i.id}`
    return {
      type: "section",
      text: { type: "mrkdwn", text: `${i.name} - _${i.description}_` },
      accessory: {
        action_id, // Assign an action_id
        type: "overflow",
        options: [
          {
            text: {
              type: "plain_text",
              text: ":pencil2: Edit",
              emoji: true,
            },
            value: "edit",
          },
          {
            text: {
              type: "plain_text",
              text: ":wastebasket: Delete",
              emoji: true,
            },
            value: "delete",
          },
        ],
      },
    }
  })

  const customInstructions = await dynamoDB.query(process.env.DYNAMO_CUSTOM_INSTRUCTION_TABLE, {
    userId: event.user,
  })

  const instructionBlockKit = customInstructions.Items.map((i) => {
    const action_id = `home_edit_or_delete_instruction_${i.id}`

    return {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `_${i.instruction}_`,
      },
      accessory: {
        action_id,
        type: "overflow",
        options: [
          {
            text: {
              type: "plain_text",
              text: ":pencil2: Edit",
              emoji: true,
            },
            value: "edit",
          },
          {
            text: {
              type: "plain_text",
              text: ":wastebasket: Delete",
              emoji: true,
            },
            value: "delete",
          },
        ],
      },
    }
  })

  //TODO: handle data more then one MB
  await client.views.publish({ user_id: event.user, view: getHomeView(stripeUrl, actionBlockKit, instructionBlockKit) })
  return true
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
  ACTION_UPDATE,
  INSTRUCTION_UPDATE,
}
// const { AllMiddlewareArgs, SlackActionMiddlewareArgs, SlackEventMiddlewareArgs } = require("@slack/bolt")
// const { getHomeManageSubscription, homeView } = require("../utils/blocks/homeBlocks")
// const { stripeService } = require("../services/stripe.service")

// const STRIPE_AIFRED_STARTER_PLAN = "prod_PwnInWPlqaW1f3"
// const STRIPE_STARTER_PAYMENT_LINK = "plink_1P6tkJHhmESxggs6yIm4SFzM"

// class HomeController {
//   /**
//    * @param {SlackEventMiddlewareArgs & AllMiddlewareArgs} event
//    */
//   async viewOpened({ context, logger, client }) {
//     try {
//       logger.info("HomeController - home view opened", context.userId)
//       await client.views.publish({ user_id: context.userId, view: homeView })
//     } catch (error) {
//       logger.warn("Home ViewOpened - Error", error)
//     }
//   }

//   /**
//    * @param {SlackActionMiddlewareArgs & AllMiddlewareArgs} action
//    */
//   async manageSubscription({ ack, body, client, logger }) {
//     try {
//       logger.info("HomeController - manageSubscription")
//       await ack()

//       const product = await stripeService.getProduct(STRIPE_AIFRED_STARTER_PLAN)
//       const lineItems = await stripeService.listPaymentLinkItems(STRIPE_STARTER_PAYMENT_LINK)
//       // logger.info("product: ", product)
//       // logger.info("lineItems: ", lineItems)

//       const productInfo = lineItems.data[0]

//       const subProduct = { ...productInfo, id: product.id }
//       const session = await stripeService.createCheckoutSession(body.user.id, product.metadata.interactions, subProduct)

//       const view = getHomeManageSubscription(session.url)
//       await client.views.open({ trigger_id: body.trigger_id, view })
//     } catch (error) {
//       logger.warn("HomeController - manageSubscription - Error", error)
//     }
//   }
// }

// module.exports = { homeController: new HomeController() }

const { Installation, InstallURLOptions } = require("@slack/bolt")
const { defaultCallbackSuccess } = require("@slack/oauth")
const { WebClient } = require("@slack/web-api")
const { Request, Response } = require("express")
const { userService } = require("../../services/user.service")
const { planService } = require("../../services/plan.service")
const { onboardingBlock, onboardingText } = require("../../utils/blocks/onboardBlocks")
const { customLogger } = require("../../services/customLogger.service")
const { publishHomeView } = require("../../controllers/home.controller")
const { LOGGER_ACTION } = require("../../utils/enums/customLogger.enum")

/**
 * @param {Installation} installation
 * @param {InstallURLOptions} _installOptions
 * @param {Request} _req
 * @param {Response} res
 */
async function success(installation, _installOptions, _req, res) {
  const { id: userId, token } = installation.user
  const client = new WebClient(installation?.bot?.token)

  customLogger.info("", {
    message: "Alfred Installation has been successful",
    section: "installationSuccess",
    userId,
  })

  let teamId
  try {
    const { user } = await client.users.info({ user: userId, token })
    if (!user) {
      customLogger.warn("Warning - Installation success Message - Warning in saving user data: \n", `No user found with id ${userId}`)
      return
    }

    const { id, enterprise_user, name, profile } = user
    teamId = user.team_id
    const email = profile?.email
    const enterpriseId = enterprise_user?.enterprise_id

    const newUser = await userService.createUser({ id, name, email, teamId, enterpriseId })

    customLogger.logEvent({
      event: "alfredInstalled",
      teamId,
      enterpriseId,
      distinct_id: userId,
      functionName: "success",
      action: LOGGER_ACTION.SUCCESS,
      params: {
        plan: "trial",
        workspaceName: installation?.team?.name || installation?.enterprise?.name,
        email,
      },
    })

    const trialPeriod = Number(process.env.STRIPE_TRIAL_PERIOD_DAYS || 0) || undefined
    await planService.createTrialPlan(newUser.stripeId, teamId, trialPeriod)

    //     await client.chat.postMessage({
    //       channel: userId,
    //       blocks: onboardingBlock,
    //       text: onboardingText,
    //     })
    //     await publishHomeView(teamId, userId, client)

    await publishHomeAfterPostingMessage({ client, userId, teamId })
    return defaultCallbackSuccess(installation, _installOptions, _req, res)
    // return res.send("successful!")
  } catch (error) {
    if (error.message === "Installation Already Exists") {
      //       await client.chat.postMessage({
      //         channel: userId,
      //         blocks: onboardingBlock,
      //         text: onboardingText,
      //       })
      //       if (teamId) await publishHomeView(teamId, userId, client)

      //       customLogger.warn("Error Occurred - Installation success Message", error)
      //       return defaultCallbackSuccess(installation, _installOptions, _req, res)

      await publishHomeAfterPostingMessage({ client, userId, teamId, error })
      return defaultCallbackSuccess(installation, _installOptions, _req, res)

      // return res.send("successful!")
    }
    customLogger.error("Error Occurred - Installation success Message - Error in saving user data", error)
    return res.send("failure")
  }
}

const publishHomeAfterPostingMessage = async ({ client, userId, teamId, error }) => {
  await client.chat.postMessage({
    channel: userId,
    blocks: onboardingBlock,
    text: onboardingText,
  })
  if (teamId) await publishHomeView(teamId, userId, client)

  if (error) customLogger.warn("Warning - Installation success Message", error)
}

module.exports = { success }

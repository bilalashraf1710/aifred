const { Installation, InstallURLOptions } = require("@slack/bolt")
const { defaultCallbackSuccess } = require("@slack/oauth")
const { WebClient } = require("@slack/web-api")
const { Request, Response } = require("express")
const { userService } = require("../../services/user.service")
const { planService } = require("../../services/plan.service")
const { onboardingBlock } = require("../../utils/blocks/onboardBlocks")
const SentryService = require("../../services/sentry.service")
const Mixpanel = require("../../services/mixpanel.service")

/**
 * @param {Installation} installation
 * @param {InstallURLOptions} _installOptions
 * @param {Request} _req
 * @param {Response} res
 */
async function success(installation, _installOptions, _req, res) {
  const userId = installation.user.id
  const client = new WebClient(installation.bot?.token)
  SentryService.captureEventWrapper({
    message: "Al-fred Installation has been successful",
    section: "installation success",
    userId: installation.user.id,
  })
  Mixpanel.track("installation success", { message: "Al-fred Installation has been successful" })

  try {
    const { user } = await client.users.info({ user: userId })
    if (!user) {
      throw new Error(`No user found with id ${userId}`)
    }

    const { id, team_id: teamId, enterprise_user, name, profile } = user
    const email = profile?.email
    const enterpriseId = enterprise_user?.enterprise_id

    const newUser = await userService.createUser({ id, name, email, teamId, enterpriseId })

    const trialPeriod = Number(process.env.STRIPE_TRIAL_PERIOD_DAYS || 0) || undefined
    await planService.createTrialPlan(newUser.stripeId, id, trialPeriod)

    await client.chat.postMessage({
      token: installation.bot.token,
      channel: installation.user.id,
      blocks: onboardingBlock,
    })

    return defaultCallbackSuccess(installation, _installOptions, _req, res)
    // return res.send("successful!")
  } catch (e) {
    if (e.message === "User Already Exists") {
      // return res.send("successful!")
      Mixpanel.track("Error", { message: `Error Occurred - Installation success Message ${e}` })
      SentryService.captureException("Error Occurred - Installation success Message", e)
      return defaultCallbackSuccess(installation, _installOptions, _req, res)
    }
    Mixpanel.track("Error", { message: `Error Occurred - Installation success Message - Error in saving user data ${e}` })
    SentryService.captureException("Error Occurred - Installation success Message - Error in saving user data", e)

    console.log("Error in saving user data", e)
    return res.send("failure")
  }
}

module.exports = { success }

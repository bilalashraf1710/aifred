const { Installation, InstallURLOptions } = require("@slack/bolt")
const { defaultCallbackSuccess } = require("@slack/oauth")
const { WebClient } = require("@slack/web-api")
const { Request, Response } = require("express")
const { userService } = require("../../services/user.service")
const { planService } = require("../../services/plan.service")
const { onboardingBlock } = require("../../utils/blocks/onboardBlocks")

/**
 * @param {Installation} installation
 * @param {InstallURLOptions} _installOptions
 * @param {Request} _req
 * @param {Response} res
 */
async function success(installation, _installOptions, _req, res) {
  const userId = installation.user.id
  const client = new WebClient(installation.bot?.token)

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
    await planService.createTrialPlan(newUser.stripeId, teamId, trialPeriod)

    await client.chat.postMessage({
      token: installation.bot.token,
      channel: installation.user.id,
      blocks: onboardingBlock,
    })

    return defaultCallbackSuccess(installation, _installOptions, _req, res)
    // return res.send("successful!")
  } catch (error) {
    if (error.message === "Installation Already Exists") {
      await client.chat.postMessage({
        token: installation.bot.token,
        channel: installation.user.id,
        blocks: onboardingBlock,
      })
      return defaultCallbackSuccess(installation, _installOptions, _req, res)
      // return res.send("successful!")
    }
    console.log("Error in saving user data", error)
    return res.send("failure")
  }
}

module.exports = { success }

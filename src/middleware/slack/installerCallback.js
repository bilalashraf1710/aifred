const { Installation, InstallURLOptions } = require("@slack/bolt")
const { defaultCallbackSuccess } = require("@slack/oauth")
const { WebClient } = require("@slack/web-api")
const { Request, Response } = require("express")
const { userService } = require("../../services/user.service")
const { planService } = require("../../services/plan.service")
const { onboardingBlock } = require("../../utils/blocks/onboardBlocks")
const { customLogger } = require("../../services/customLogger.service")

/**
 * @param {Installation} installation
 * @param {InstallURLOptions} _installOptions
 * @param {Request} _req
 * @param {Response} res
 */
async function success(installation, _installOptions, _req, res) {
  const userId = installation.user.id
  const client = new WebClient(installation.bot?.token)

  customLogger.info("", {
    message: "Al-fred Installation has been successful",
    section: "installationSuccess",
    userId: installation.user.id,
  })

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
      text: "Hi :wave:, I'm Alfred, your AI-butler!I hope you're having a great day. I'm here to make your daily tasks easier. Here's how you can call on me:",
    })

    return defaultCallbackSuccess(installation, _installOptions, _req, res)
    // return res.send("successful!")
  } catch (error) {
    if (error.message === "Installation Already Exists") {
      await client.chat.postMessage({
        token: installation.bot.token,
        channel: installation.user.id,
        blocks: onboardingBlock,
        text: "Hi :wave:, I'm Alfred, your AI-butler!I hope you're having a great day. I'm here to make your daily tasks easier. Here's how you can call on me:",
      })

      customLogger.warn("Error Occurred - Installation success Message", error)
      return defaultCallbackSuccess(installation, _installOptions, _req, res)
      // return res.send("successful!")
    }
    customLogger.warn("Error Occurred - Installation success Message - Error in saving user data", error)
    return res.send("failure")
  }
}

module.exports = { success }

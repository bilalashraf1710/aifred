const { UserInput } = require("../models/input/userInput.model")
const { User } = require("../models/user.model")
const { userRepository } = require("../repositories/user.repository")
const { teamRepository } = require("../repositories/team.repository")
const { stripeService } = require("./stripe.service")
const { LOGGER_ACTION } = require("../utils/enums/customLogger.enum")
const { customLogger } = require("./customLogger.service")

class UserService {
  /**
   * @param {UserInput} user
   * @returns {Promise<Pick<User, 'id' | "stripeId">>}
   */
  async createUser({ id, email, name, teamId, enterpriseId }) {
    const existing = await teamRepository.get({ id: teamId })
    // const existing = await userRepository.get({ id })
    if (existing) {
      customLogger.logEvent({
        event: "alfredAuthorize",
        teamId,
        enterpriseId,
        distinct_id: id,
        functionName: "createUser",
        params: { plan: "trial" },
        action: LOGGER_ACTION.SUCCESS,
        params: { email },
      })

      await userRepository.put({ id, email, name, teamId, enterpriseId })
      console.log(`Team with slackId ${id} and stripeId ${existing.stripeId} already exists`)
      throw new Error(`Installation Already Exists`)
    }

    const stripeCustomer = await stripeService.createCustomer(name, email)
    if (!stripeCustomer) {
      console.log(`Couldn't create a stripe user for slackId ${id} (${profile?.email})`)
      throw new Error(`Stripe Creation Error`)
    }

    const stripeId = stripeCustomer.id
    await userRepository.put({ id, email, name, teamId, enterpriseId })
    await teamRepository.put({ id: teamId, stripeId, email })

    return { id, stripeId }
  }
}

module.exports = { userService: new UserService() }

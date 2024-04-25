const { UserInput } = require("../models/input/userInput.model")
const { User } = require("../models/user.model")
const { userRepository } = require("../repositories/user.repository")
const { stripeService } = require("./stripe.service")

class UserService {
  /**
   * @param {UserInput} user
   * @returns {Promise<Pick<User, 'id' | "stripeId">>}
   */
  async createUser({ id, email, name, teamId, enterpriseId }) {
    const existingUser = await userRepository.get({ id })
    if (existingUser.Item) {
      const stripeId = existingUser.Item?.stripeId
      console.log(`User with slackId ${id} and stripeId ${stripeId} already exists`)
      throw new Error(`User Already Exists`)
    }

    const stripeCustomer = await stripeService.createCustomer(name, email)
    if (!stripeCustomer) {
      console.log(`Couldn't create a stripe user for slackId ${id} (${profile?.email})`)
      throw new Error(`Stripe Creation Error`)
    }

    const stripeId = stripeCustomer.id
    await userRepository.put({ id, stripeId, email, name, teamId, enterpriseId })

    return { id, stripeId }
  }
}

module.exports = { userService: new UserService() }

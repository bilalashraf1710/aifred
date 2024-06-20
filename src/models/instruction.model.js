class Instruction {
  /** @type {string} */
  id

  /** @type {string} */
  userId

  /** @type {string} */
  instruction

  /** @type {string} ISO Date */
  createdAt
}

class InstructionKey {
  /** @type {string} */
  id

  /** @type {string} */
  userId
}

class InstructionInput {
  /** @type {string} */
  userId

  /** @type {string} */
  instruction
}

module.exports = { Instruction, InstructionInput, InstructionKey }

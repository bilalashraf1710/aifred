const { LOGGER_INVOKER, LOGGER_ACTION } = require("../utils/enums/customLogger.enum")

async function alfredInstallationAction({ logger, context, ack }) {
  await ack()
  logger.logEvent({
    event: "alfredAuthorize",
    teamId: context.teamId,
    distinct_id: context.userId,
    functionName: "alfredInstallationAction",
    invoker: LOGGER_INVOKER.MODAL,
    action: LOGGER_ACTION.CLICK,
  })
}

async function alfredManagePlan({ logger, context, ack }) {
  await ack()
  logger.logEvent({
    event: "alfredHomeTab",
    teamId: context.teamId,
    distinct_id: context.userId,
    functionName: "alfredManagePlan",
    invoker: LOGGER_INVOKER.HOME_TAB,
    action: LOGGER_ACTION.MANAGE_PLAN,
  })
}

module.exports = { alfredInstallationAction, alfredManagePlan }

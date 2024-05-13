async function askFlowSubmission({ ack, view }) {
  await ack()

  console.log("\n\nview", JSON.stringify(view.private_metadata))
  console.log("\n\nview", view.state.values)
}

async function chatActionAskDispatch({ ack }) {
  await ack()
  console.log("in chat button action ")
}

module.exports = { askFlowSubmission, chatActionAskDispatch }

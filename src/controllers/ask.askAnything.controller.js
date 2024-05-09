async function askInAskAnything({ ack, view }) {
  await ack()

  console.log("view", view.state.values)
}

async function chatButton({ ack }) {
  await ack()
  console.log("in chat button action ")
}

module.exports = { askInAskAnything, chatButton }

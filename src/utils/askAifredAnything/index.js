const { getAskAifredAnswerModal } = require("../blocks/askAnything/askAifredAnythingBlocks")

const getOuterElement = (text) => [createRichText(text)]

const createRichText = (text) => ({ type: "rich_text_section", elements: [{ type: "text", text }] })

const updateView = async ({ client, external_id, elements, private_metadata, token }) => {
  const channelInfo = await client.conversations.info({ token, channel: private_metadata.channel })
  const view = getAskAifredAnswerModal(
    elements,
    JSON.stringify(private_metadata),
    private_metadata.selectedOption,
    channelInfo.channel.name
  )
  await client.views.update({ external_id, view })
}

module.exports = {
  createRichText,
  getOuterElement,
  updateView,
}

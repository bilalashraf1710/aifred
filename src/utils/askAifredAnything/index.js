const { AskAnythingType, MessageContext } = require("../enums/askAnything.enum")
const { getThinkingModal, getAskAifredAnswerModal } = require("../blocks/askAifredAnythingBlocks")

const getOuterElement = (user_id, text) => [createRichText(user_id, text)]

const createRichText = (user_id, text) => ({
  type: "rich_text_section",
  elements: [
    //     {
    //       type: "user",
    //       user_id,
    //     },
    {
      type: "text",
      text: ` - ${text}\n`,
    },
  ],
})

const createZeroMessageSection = (text) => [
  {
    type: "rich_text_section",
    elements: [
      {
        type: "text",
        text,
      },
    ],
  },
]

const updateView = async ({ client, external_id, elements, private_metadata }) => {
  await client.views.update({
    external_id,
    view: getAskAifredAnswerModal(elements, JSON.stringify(private_metadata), private_metadata.selectedOption),
  })
}

const noDataView = async ({ private_metadata, client, external_id }) => {
  const noData =
    private_metadata.messageContext === MessageContext.LATEST_MESSAGES
      ? createZeroMessageSection("No Latest Messages")
      : private_metadata.messageContext === MessageContext.UNREAD_MESSAGES
        ? createZeroMessageSection("No unread Messages")
        : createZeroMessageSection("No Messages in the last 7 days")

  await updateView({ client, external_id, private_metadata, elements: noData })
}

module.exports = {
  createRichText,
  createZeroMessageSection,
  getOuterElement,
  noDataView,
  updateView,
}

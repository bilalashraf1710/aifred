const { OpenAI } = require("@langchain/openai")
const { ChatOllama } = require("@langchain/community/chat_models/ollama")
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai")
const { HarmBlockThreshold, HarmCategory } = require("@google/generative-ai")

const { SlackMessageDocumentLoader } = require("./slack")
const { TargetRephraser } = require("./targetRephraser")

const { MessageElement: ConvHistoryMessage } = require("@slack/web-api/dist/response/ConversationsHistoryResponse")
const { MessageElement: ConvRepliesMessage } = require("@slack/web-api/dist/response/ConversationsRepliesResponse")

/**
 * ------------------------------------------------------------
 * OpenAI - ChatPGT 3.5
 * NOTE: API not available on free plan?
 * ------------------------------------------------------------
 */
const modelAgainstTarget = new OpenAI({
  modelName: "gpt-3.5-turbo",
  temperature: 0.2,
})

/**
 * ------------------------------------------------------------
 * OpenAI - ChatPGT 4
 * NOTE: model not available on free plan
 * ------------------------------------------------------------
 */
// const modelAgainstTarget = new OpenAI({
//   modelName: "gpt-4",
//   temperature: 0.2,
// })

/**
 * ------------------------------------------------------------
 * Ollama - Llama2
 * - llama2-7b-chat needs 8GB of RAM - to run it on AWS,
 *   we'd need to assign at least this much to the handler
 * - slow on my PC, even simple prompts take around 10-20s
 *   and longer responses it takes around a 30-40s:
 *   - Time to first token: ~2s
 *   ? Prompt tokens: ~200 for simple prompts,
 *     ~400 for longer responses
 * ~ variable quality of responses:
 *   ~ even with prompt guard, it has a tendency to add
 *     unnecessary text, like "Sure thing!" or "Here is the ..."
 *   + TLDR - looks good
 *   + Elaborate - looks good
 *   ~ Explain to grandma - responses have additions like
 *     *giggles* or *wink*... it's much better when prompting
 *     a similar "Explain like I'm five"
 *   - Translate to ... - tested with Polish, the responses
 *     were mostly illegible, with some English mixed in
 *   + Summarize - looks good
 *   + Action item - looks good
 * ------------------------------------------------------------
 */
// const modelAgainstTarget = new ChatOllama({
//   baseUrl: "http://localhost:11434",
//   model: "llama2",
//   temperature: 0.2,
// })

/**
 * ------------------------------------------------------------
 * Ollama - mistral
 * - mistral-7b-chat needs 8GB of RAM - to run it on AWS,
 *   we'd need to assign at least this much to the handler
 * ~ prompts generally take around 10-20 seconds on my PC:
 *   - Time to first token: ~2s
 *   ? Prompt tokens: ~200 for simple prompts,
 *     ~400 for longer responses
 * + generally good quality of messages:
 *   + generally didn't notice any additional unnecessary text
 *   + TLDR: looks good
 *   + Elaborate: looks good
 *   + Explain to grandma: looks good
 *   - Translate to ... - tested with Polish, the responses
 *     were written in broken Polish, a bit hard to understand.
 *     Sometimes it first outputs rephrased message and then
 *     its translation, which is weird
 *   + Summarize: looks good
 *   + Action item: looks good
 * ------------------------------------------------------------
 */
// const modelAgainstTarget = new ChatOllama({
//   baseUrl: "http://localhost:11434",
//   model: "mistral",
//   temperature: 0.2,
// })

/**
 * ------------------------------------------------------------
 * Ollama - Zephyr (mistral fine-tune)
 * - zephyr-7b-chat needs 8GB of RAM - to run it on AWS,
 *   we'd need to assign at least this much to the handler
 * - slow on my PC, even simple prompts take around 10-20s
 *   and longer responses it takes around a 30-40s:
 *   - Time to first token: ~2s
 *   ? Prompt tokens: ~200 for simple prompts,
 *     ~450 for longer responses
 * - it has a tendency to generate longer responses, even when
 *   instructed to keep them shorter
 * ~ quality of messages:
 *   ~ TLDR: looks mostly good, the summaries are longer than
 *     I'd expect from TLDR
 *   ~ Elaborate: very generic responses, not including too
 *     much relevant info from the context
 *   + Explain to grandma: looks good
 *   ~ Translate to ... - tested with Polish, more or less
 *     legible, has some tendency to add context to the output
 *   + Summarize: looks good, very similar to TLDR
 *   ~ Action item: looks mostly good, has a tendency to add
 *     a target message and instructions to the output
 * ------------------------------------------------------------
 */
// const modelAgainstTarget = new ChatOllama({
//   baseUrl: "http://localhost:11434",
//   model: "zephyr",
//   temperature: 0.2,
// })

/**
 * ------------------------------------------------------------
 * Google - Gemini
 * NOTE: Gemini API is not available in Poland or Italy.
 * Could still work when we deploy on AWS, but we're not able
 * to test it locally.
 * ------------------------------------------------------------
 */
// const modelAgainstTarget = new ChatGoogleGenerativeAI({
//   modelName: "gemini-pro",
//   maxOutputTokens: 2048,
//   temperature: 0.2,
//   safetySettings: [
//     {
//       category: HarmCategory.HARM_CATEGORY_HARASSMENT,
//       threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
//     },
//   ],
// })

/**
 *
 * @param {string} userPrompt
 * @param {ConvHistoryMessage & ConvRepliesMessage} targetMessage
 * @param {(ConvHistoryMessage & ConvRepliesMessage)[]} additionalContext
 * @returns {Promise<string>}
 */
const invokeAgainstTarget = async (userPrompt, targetMessage, additionalContext) => {
  let context = []
  if (additionalContext.length > 0) {
    // We have some additional context, so process it in a way
    const loader = new SlackMessageDocumentLoader(additionalContext)
    context = await loader.loadAndSplit()
  }

  const rephraser = new TargetRephraser(modelAgainstTarget)
  return await rephraser.rephraseTarget(userPrompt, targetMessage.text, context)
}

module.exports = { invokeAgainstTarget }

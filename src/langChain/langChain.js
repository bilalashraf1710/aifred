const { OpenAI } = require("@langchain/openai")
const { ChatOllama } = require("@langchain/community/chat_models/ollama")
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai")
const { HarmBlockThreshold, HarmCategory } = require("@google/generative-ai")

const { SlackMessageDocumentLoader } = require("./slack")
const { TargetRephraser } = require("./targetRephraser")

const { MessageElement: ConvHistoryMessage } = require("@slack/web-api/dist/response/ConversationsHistoryResponse")
const { MessageElement: ConvRepliesMessage } = require("@slack/web-api/dist/response/ConversationsRepliesResponse")

// TODO: check why there is such a big time discrepancy between local LLMs and OpenAI

/**
 * ------------------------------------------------------------
 * OpenAI - ChatGPT 3.5
 * ~ doesn't need any additional resources on AWS, but there is
 *   a cost per token ($0.0002 - $0.0003 for typical 200-400
 *   token prompts)
 * ? pretty fast compared to tests of local LLMs - prompts take
 *   ~1-2 seconds
 *   ? Time to first token: N/A
 *   ? Prompt tokens: ~200 for simple prompts,
 *     ~400 for longer responses
 * + good quality of responses:
 *   + TLDR - looks good
 *   ~ Elaborate - it elaborates mainly on the target message,
 *     not including much information from additional context
 *   ~ Explain to grandma - looks ok, a bit dry in style
 *   + Translate to ... - tested with Polish, looks good
 *   ~ Summarize - it summarizes target message, not including
 *     much information from additional context
 *   + Action item - looks good
 * ------------------------------------------------------------
 */
const modelAgainstTarget = new OpenAI({
  modelName: "gpt-3.5-turbo",
  openAIApiKey: process.env.OPENAI_API_KEY,
  temperature: 0.2,
})

/**
 * ------------------------------------------------------------
 * OpenAI - ChatGPT 4
 * ~ doesn't need any additional resources on AWS, but there is
 *   a cost per token ($0.009 - $0.018 for typical 200-400
 *   token prompts)
 * ? still fast compared to tests of local LLMs, but not as fast
 *   as gpt-3.5-turbo - prompts take ~2.5-5s
 *   ? Time to first token: N/A
 *   ? Prompt tokens: ~200 for simple prompts,
 *     ~400 for longer responses
 * + very good quality of responses:
 *   + TLDR - looks good
 *   + Elaborate - looks good
 *   + Explain to grandma - looks good
 *   + Translate to ... - tested with Polish, looks good
 *   + Summarize - looks good
 *   + Action item - looks good
 * ------------------------------------------------------------
 */
// const modelAgainstTarget = new OpenAI({
//   modelName: "gpt-4",
//   openAIApiKey: process.env.OPENAI_API_KEY,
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
    // We have some additional context, so process it in a way that LangChain understands
    const loader = new SlackMessageDocumentLoader(additionalContext)
    context = await loader.loadAndSplit()
  }

  const rephraser = new TargetRephraser(modelAgainstTarget)
  return await rephraser.rephraseTarget(userPrompt, targetMessage.text, context)
}

module.exports = { invokeAgainstTarget }

// Stands in for the Claude library in the tests: answers come from `ai.answer`, and every request is written down.
export const ai: { asked: any[]; answer: (params: any) => any } = { asked: [], answer: () => { throw new Error("no answer set"); } };
class APIError extends Error { constructor(public status?: number, m = "api error") { super(m); } }
class RateLimitError extends APIError { constructor() { super(429); } }
class APIConnectionError extends APIError { constructor() { super(undefined, "connection"); } }
const create = async (params: any) => { ai.asked.push(params); return ai.answer(params); };
export default class Anthropic { static APIError = APIError; static RateLimitError = RateLimitError; static APIConnectionError = APIConnectionError; messages = { create }; beta = { messages: { create } }; }

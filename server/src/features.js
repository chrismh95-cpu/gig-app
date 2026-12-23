// The switchboard: every feature that costs money each time it's used, in one place.
// - AI_PLAN (Cloudflare variable) picks which ones exist at all: free, basic or full. Not set = full.
// - AI_OFF turns single ones off, whatever the plan: "read_files,sort".
// The app asks /api/me what's on and leaves out the buttons for the rest, so nothing else has to change.
// Prices and what each one costs: gig-app/AI-COSTS.md in the private Builds repo.
export const PLANS = {
  free: [],
  basic: ["sort", "read_text"],
  full: ["sort", "read_text", "read_files"],
};
// How many times a month each person can use one. The calendar sorts keep their own setting, AI_CALLS_PER_MONTH.
const CAPS = { read_text: 40, read_files: 20 };
// `user` isn't used yet: when people pay for different plans, this is the one line that changes.
export const planOf = (env, user) => PLANS[String(env.AI_PLAN || "full").toLowerCase()] || PLANS.free;
export const isOn = (env, user, f) => !!env.ANTHROPIC_API_KEY && planOf(env, user).includes(f) && !String(env.AI_OFF || "").split(/[\s,]+/).includes(f);
export const capOf = (env, f) => { const v = String(env["AI_CAP_" + f.toUpperCase()] ?? "").trim(); return v && +v >= 0 ? +v : CAPS[f]; };   // 0 = none

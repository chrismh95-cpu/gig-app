// The remote. node tools/judge/remote.mjs <session> <command> [words]   (JUDGE_PORT if the service isn't on 4777)
const [session, cmd, ...args] = process.argv.slice(2);
if (!session || !cmd) { console.log("remote.mjs <session> <command> [words]"); process.exit(1); }
try {
  const r = await fetch(`http://127.0.0.1:${process.env.JUDGE_PORT || 4777}/do`, { method: "POST", body: JSON.stringify({ session, cmd, args }) }), o = await r.json();
  console.log(o.text || o.error);
} catch (e) { console.log("The phone is off (the test service isn't running)."); process.exit(1); }

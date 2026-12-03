// Deliver a message to Bill. Live: the Meritus Slack app posts to his direct
// messages. Simulated: the message is kept for the preview page instead.

export function simulatedSlack(store) {
  // about: the submission a message belongs to, so the test page can show it.
  return async (text, now = new Date(), about = null) => {
    const key = `outbox/${now.toISOString()}-${Math.random().toString(36).slice(2, 8)}`;
    await store.set(key, { at: now.toISOString(), text, ...(about ? { about } : {}) });
    return { ok: true, mode: "simulated" };
  };
}

export function liveSlack(token, channel, fetchFn = fetch) {
  return async (text) => {
    const res = await fetchFn("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8", authorization: `Bearer ${token}` },
      body: JSON.stringify({ channel, text, unfurl_links: false, unfurl_media: false }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.ok) throw new Error(`Slack did not accept the message (${body.error ?? res.status}).`);
    return { ok: true, mode: "live" };
  };
}

export function defaultSlack(store, mode, env = process.env) {
  if (mode !== "live") return simulatedSlack(store);
  if (!env.SLACK_BOT_TOKEN || !env.SLACK_CHANNEL) throw new Error("Slack is set to live but its token or channel is missing.");
  return liveSlack(env.SLACK_BOT_TOKEN, env.SLACK_CHANNEL);
}

export async function outbox(store) {
  const keys = await store.list("outbox/");
  return Promise.all(keys.map((k) => store.get(k)));
}

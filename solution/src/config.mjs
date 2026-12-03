// Each connection runs in "simulated" or "live" mode. Simulated is the
// default, so nothing touches the real mailbox, Slack or stored records until
// Meritus switches a connection to live in Netlify's settings.

export function modes(env = process.env) {
  return {
    mail: env.MAIL_MODE === "live" ? "live" : "simulated",
    slack: env.SLACK_MODE === "live" ? "live" : "simulated",
    creatio: env.CREATIO_MODE === "live" ? "live" : "simulated",
  };
}

// Repeats from the same sender with the same request inside this window are
// one submission (design: "within ten minutes").
export const REPEAT_WINDOW_MS = 10 * 60 * 1000;

// A new submission waits this long before it is briefed, so that repeats
// sent seconds apart are combined into the one brief.
export const SETTLE_MS = 90 * 1000;

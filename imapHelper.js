import Imap from "imap-simple";
import { simpleParser } from "mailparser";
import dotenv from "dotenv";
dotenv.config();

const {
  EMAIL_HOST,
  EMAIL_PORT,
  EMAIL_USER,
  EMAIL_PASS,
  EMAIL_TLS = "true",
  MAILBOX = "INBOX",
  SEARCH_FROM = "",
  OTP_REGEX = "\\b(\\d{4,8})\\b",
  OTP_POLL_INTERVAL_MS = "3000",
  OTP_TIMEOUT_MS = "120000"
} = process.env;

const otpRegex = new RegExp(OTP_REGEX);

const imapConfig = {
  imap: {
    user: EMAIL_USER,
    password: EMAIL_PASS,
    host: EMAIL_HOST,
    port: Number(EMAIL_PORT || 993),
    tls: EMAIL_TLS === "true",
    authTimeout: 30000
  },
  onmail: () => {}
};

export async function waitForOtp({ sinceDate = null } = {}) {
  const start = Date.now();
  const timeout = Number(OTP_TIMEOUT_MS);
  const pollInterval = Number(OTP_POLL_INTERVAL_MS);

  while (Date.now() - start < timeout) {
    let connection;
    try {
      connection = await Imap.connect(imapConfig);
      await connection.openBox(MAILBOX);

      const searchCriteria = ["UNSEEN"];
      if (SEARCH_FROM) searchCriteria.push(["FROM", SEARCH_FROM]);
      if (sinceDate) searchCriteria.push(["SINCE", sinceDate]);

      const fetchOptions = { bodies: [""], markSeen: true };
      let results = await connection.search(searchCriteria, fetchOptions);
      if (!results || results.length === 0) {
        const fallbackCriteria = ["ALL"];
        if (SEARCH_FROM) fallbackCriteria.push(["FROM", SEARCH_FROM]);
        if (sinceDate) fallbackCriteria.push(["SINCE", sinceDate]);
        results = await connection.search(fallbackCriteria, fetchOptions);
      }

      if (results && results.length) {
        const latest = results[results.length - 1];
        const all = latest.parts.find(p => p.which === "");
        const raw = all ? all.body : "";
        const parsed = await simpleParser(raw);
        const text = (parsed.text || parsed.html || "").toString();
        const m = text.match(otpRegex);
        if (m) {
          const otp = m[1] || m[0];
          await connection.end();
          return otp;
        }
      }
      await connection.end();
    } catch (err) {
      if (connection) try { await connection.end(); } catch {}
      console.error("IMAP poll error:", err.message || err);
    }
    await new Promise(r => setTimeout(r, pollInterval));
  }
  throw new Error("OTP not found within timeout");
}

import dotenv from "dotenv";
dotenv.config();

import { chromium } from "playwright";
import { waitForOtp } from "./imapHelper.js";

const {
  LOGIN_URL,
  USERNAME,
  PASSWORD,
  USERNAME_SELECTOR,
  PASSWORD_SELECTOR,
  SEND_OTP_BUTTON_SELECTOR,
  OTP_INPUT_SELECTOR,
  SUBMIT_SELECTOR
} = process.env;

if (!LOGIN_URL) {
  console.error("Please set LOGIN_URL in .env");
  process.exit(1);
}

async function run() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(LOGIN_URL, { waitUntil: "networkidle" });

    if (USERNAME && USERNAME_SELECTOR) {
      await page.fill(USERNAME_SELECTOR, USERNAME);
    }
    if (PASSWORD && PASSWORD_SELECTOR) {
      await page.fill(PASSWORD_SELECTOR, PASSWORD);
    }

    if (SEND_OTP_BUTTON_SELECTOR) {
      await page.click(SEND_OTP_BUTTON_SELECTOR);
    } else if (SUBMIT_SELECTOR) {
      await page.click(SUBMIT_SELECTOR);
    }

    console.log("OTP requested. Waiting for email...");
    const sinceDate = new Date().toISOString().split("T")[0];
    const otp = await waitForOtp({ sinceDate });

    console.log("OTP found:", otp);

    if (!OTP_INPUT_SELECTOR) {
      throw new Error("OTP_INPUT_SELECTOR not set in .env");
    }

    await page.fill(OTP_INPUT_SELECTOR, otp);
    if (SUBMIT_SELECTOR) {
      await page.click(SUBMIT_SELECTOR);
    } else {
      await page.keyboard.press("Enter");
    }

    await page.waitForTimeout(3000);
    console.log("Login attempted with OTP.");
  } catch (err) {
    console.error("Error:", err);
  } finally {
    // await browser.close();
  }
}

run();

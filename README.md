# OTP Login Automation (Node + Playwright + IMAP)

Automates login that requires OTP from email.

## Setup
1. Copy `.env.example` to `.env` and fill values.
2. Install dependencies:
   ```bash
   npm install
   npm run install-browsers
   ```
3. Run:
   ```bash
   npm start
   ```

## Notes
- Gmail: use App Password and enable IMAP.
- Adjust OTP_REGEX if OTP format differs.

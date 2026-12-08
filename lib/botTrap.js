// Spam-bot trap ("honeypot").
//
// The public forms contain a hidden field named BOT_TRAP_FIELD that real
// visitors never see or fill in (see app/components/BotTrapField.js). Simple
// spam bots fill in every field they find, so a non-empty value means the
// submission came from a bot. The API then pretends it succeeded but saves
// nothing and sends no email or SMS.

export const BOT_TRAP_FIELD = 'company_site'

export function isBotSubmission(body) {
  return Boolean(String(body?.[BOT_TRAP_FIELD] ?? '').trim())
}

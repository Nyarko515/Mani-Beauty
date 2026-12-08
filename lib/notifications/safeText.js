// Helpers that keep text typed by website visitors from being misused in the
// emails and SMS messages the site sends.

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

// Show visitor text as plain text inside an HTML email, never as live HTML.
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ESCAPES[character])
}

// Matches web links such as "https://...", "www...." or "something.com/...".
const LINK_PATTERN =
  /\b(?:https?:\/\/|www\.)\S+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|info|biz|io|co|xyz|ru|top|link|click|site|online|me|ly|gh|uk|us)\b\S*/gi

// For messages sent to the address or phone number a visitor typed in: remove
// links and angle brackets and keep the text short, so the site cannot be
// used to deliver someone else's spam or phishing links under our name.
export function stripLinks(value, maxLength = 80) {
  return String(value ?? '')
    .replace(LINK_PATTERN, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

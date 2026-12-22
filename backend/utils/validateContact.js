// Contact form ki validation (pure function — route aur tests dono use kar sakte hain)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

function validateContact(body = {}) {
  const name    = String(body.name ?? "").replace(/\s+/g, " ").trim();
  const email   = String(body.email ?? "").trim();
  const subject = String(body.subject ?? "").replace(/\s+/g, " ").trim();
  const message = String(body.message ?? "").replace(/\r\n/g, "\n").trim();

  if (name.length < 2 || name.length > 60 || CONTROL_RE.test(name))
    return { error: "Naam 2 se 60 characters ka hona chahiye." };
  if (!EMAIL_RE.test(email) || email.length > 120)
    return { error: "Valid email address daalo." };
  if (subject.length > 100 || CONTROL_RE.test(subject))
    return { error: "Subject max 100 characters ka ho." };
  if (message.length < 10)
    return { error: "Message kam se kam 10 characters ka likho." };
  if (message.length > 1000 || CONTROL_RE.test(message))
    return { error: "Message max 1000 characters ka ho." };

  return { value: { name, email: email.toLowerCase(), subject, message } };
}

module.exports = { validateContact };
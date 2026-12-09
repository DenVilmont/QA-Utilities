// Random email addresses that can never receive mail.
// ".test" is a top-level domain reserved for testing (RFC 2606 / RFC 6761): it is never registered and never
// resolves, so the address does not exist and no mail is sent anywhere, even if the tested app tries to send it.
// Built-in validators (Angular Validators.email, .NET EmailAddressAttribute) accept it as a normal address.
export const EMAIL_DOMAIN = 'example.test';

const EMAIL_PREFIX = 'test';
const SUFFIX_LENGTH = 4;
const SUFFIX_CHARACTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';

// test-YYYYMMDD-HHMM-xxxx@example.test, for example test-20261209-1058-k3f9@example.test.
// The date and time (local) help to find the created record later; the random end makes two addresses
// generated in the same minute different, for forms that require a unique email.
export function generateRandomEmail(date = new Date()) {
  return `${EMAIL_PREFIX}-${formatDate(date)}-${formatTime(date)}-${createRandomSuffix()}@${EMAIL_DOMAIN}`;
}

function formatDate(date) {
  return `${date.getFullYear()}${padTwoDigits(date.getMonth() + 1)}${padTwoDigits(date.getDate())}`;
}

function formatTime(date) {
  return `${padTwoDigits(date.getHours())}${padTwoDigits(date.getMinutes())}`;
}

function padTwoDigits(value) {
  return String(value).padStart(2, '0');
}

function createRandomSuffix() {
  let suffix = '';

  for (let index = 0; index < SUFFIX_LENGTH; index += 1) {
    suffix += SUFFIX_CHARACTERS.charAt(Math.floor(Math.random() * SUFFIX_CHARACTERS.length));
  }

  return suffix;
}

/**
 * Keeps the year of the copyright notice current, as the site may not be deployed for a while after New Year.
 * Without this script it is the year of the last deploy (`withParts`).
 */
const notice = document.getElementById('copyright')!;
notice.textContent = notice.textContent.replace(/\d{4}/, String(new Date().getFullYear()));

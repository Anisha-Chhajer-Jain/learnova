const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function isDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function isTime(value) {
  return typeof value === "string" && TIME_PATTERN.test(value);
}

function isEmail(value) {
  return typeof value === "string" && EMAIL_PATTERN.test(value.trim());
}

function invalid(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function cleanAttachmentList(value) {
  if (!Array.isArray(value) || value.length > 10) {
    throw invalid("Attachments must be a list of at most 10 files.");
  }
  return value.map((attachment) => {
    if (!attachment || typeof attachment !== "object") {
      throw invalid("Each attachment must include valid file details.");
    }
    const { id, name, mimeType, kind } = attachment;
    if (
      typeof id !== "string" || id.length < 1 || id.length > 200
      || typeof name !== "string" || name.trim().length < 1 || name.length > 255
      || typeof mimeType !== "string" || mimeType.length > 150
      || !["photo", "document"].includes(kind)
    ) {
      throw invalid("An attachment has invalid file details.");
    }
    return {
      id,
      name: name.trim(),
      mimeType,
      kind,
    };
  });
}

module.exports = { cleanAttachmentList, isDateOnly, isEmail, isTime };

// Helper utilities for validation + formatting
export function validateEmail(email) {
  if (!email) return false;
  // simple but decent regex
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
  return re.test(String(email).trim());
}

export function validatePhone(phone) {
  if (!phone) return false;
  // allow digits, plus, spaces, hyphens. ensure at least 7 digits
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function allowedFileType(fileName) {
  const allowed = ['pdf', 'doc', 'docx'];
  const ext = (fileName || '').split('.').pop().toLowerCase();
  return allowed.includes(ext);
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
}

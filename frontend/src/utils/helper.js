// Signup Validations
const validatePhone = (phone) => {
  if (!phone) return "Phone number is required";
  // Remove spaces and dashes
  const normalized = phone.replace(/[\s-]/g, "");
  // Nepal mobile numbers: +9779XXXXXXXXX or 9XXXXXXXXX
  const nepalMobileRegex = /^(?:\+977)?9[678]\d{8}$/;
  if (!nepalMobileRegex.test(normalized)) {
    return "Enter a valid Nepal mobile number";
  }
  return "";
};
const validatePassword = (password) => {
  if (!password) return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters";
  if (!/(?=.*[a-z])/.test(password))
    return "Password must contain at least one lowercase letter";
  if (!/(?=.*[A-Z])/.test(password))
    return "Password must contain at least one uppercase letter";
  if (!/(?=.*\d)/.test(password))
    return "Password must contain at least one number";
};
const validateAvatar = (file) => {
  if (!file) return ""; // Avatar is optional
  const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];
  if (!allowedTypes.includes(file.type)) {
    return "Avatar must be a JPG or PNG file";
  }
  const maxSize = 5 * 1024 * 1024; // 5 MB
  if (file.size > maxSize) {
    return "Avatar must be less than 5 MB";
  }
  return "";
};

export { validatePhone, validatePassword, validateAvatar };

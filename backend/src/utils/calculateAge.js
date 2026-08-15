/**
 * Reusable utility to dynamically calculate a user's current age from their Date of Birth (DOB).
 *
 * Rules:
 * - Calculates age based on whether the user's birthday has already occurred in the reference year.
 * - Compares month and day, not just (currentYear - birthYear).
 * - Handles Date objects, ISO strings, timestamps, and YYYY-MM-DD string formats cleanly.
 * - Rejects future dates (returns null).
 * - Returns a whole number (integer) age, or null if input is invalid or future date.
 *
 * @param {Date|string|number} dateOfBirth - The user's date of birth
 * @param {Date|string|number} [referenceDate=new Date()] - Optional reference date (defaults to current server date)
 * @returns {number|null} Calculated whole-number age in years, or null if invalid
 */
const calculateAge = (dateOfBirth, referenceDate = new Date()) => {
  if (!dateOfBirth) return null;

  let birthYear, birthMonth, birthDay;

  if (typeof dateOfBirth === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateOfBirth)) {
    // For date strings like "YYYY-MM-DD" or "YYYY-MM-DDT..."
    const datePart = dateOfBirth.split('T')[0];
    const parts = datePart.split('-').map(Number);
    if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
      return null;
    }
    birthYear = parts[0];
    birthMonth = parts[1] - 1; // 0-indexed month (0 = Jan, 11 = Dec)
    birthDay = parts[2];
  } else {
    const dob = dateOfBirth instanceof Date ? dateOfBirth : new Date(dateOfBirth);
    if (isNaN(dob.getTime())) return null;
    birthYear = dob.getUTCFullYear();
    birthMonth = dob.getUTCMonth();
    birthDay = dob.getUTCDate();
  }

  const today = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (isNaN(today.getTime())) return null;

  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth(); // 0-indexed
  const currentDay = today.getDate();

  // Create date instances for exact comparison to prevent future birth dates
  const birthDateObj = new Date(birthYear, birthMonth, birthDay);
  const todayDateObj = new Date(currentYear, currentMonth, currentDay);

  if (birthDateObj > todayDateObj) {
    return null; // Future DOB is invalid
  }

  let age = currentYear - birthYear;
  const monthDiff = currentMonth - birthMonth;

  // If the birth month hasn't arrived yet this year,
  // or it is the birth month but the current day is before the birth day, decrement age
  if (monthDiff < 0 || (monthDiff === 0 && currentDay < birthDay)) {
    age--;
  }

  return age >= 0 ? age : null;
};

module.exports = {
  calculateAge,
};

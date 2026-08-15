export const validateWeightVal = (weight) => {
  const weightVal = Number(weight);
  if (weight === undefined || weight === null || weight === '') {
    return 'Weight is required';
  }
  if (isNaN(weightVal) || weightVal < 20 || weightVal > 300) {
    return 'Weight must be between 20 and 300 kg';
  }
  return '';
};

export const calculateAge = (dateOfBirth, referenceDate = new Date()) => {
  if (!dateOfBirth) return null;

  let birthYear, birthMonth, birthDay;

  if (typeof dateOfBirth === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateOfBirth)) {
    const datePart = dateOfBirth.split('T')[0];
    const parts = datePart.split('-').map(Number);
    if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
      return null;
    }
    birthYear = parts[0];
    birthMonth = parts[1] - 1;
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
  const currentMonth = today.getMonth();
  const currentDay = today.getDate();

  const birthDateObj = new Date(birthYear, birthMonth, birthDay);
  const todayDateObj = new Date(currentYear, currentMonth, currentDay);

  if (birthDateObj > todayDateObj) {
    return null;
  }

  let age = currentYear - birthYear;
  const monthDiff = currentMonth - birthMonth;

  if (monthDiff < 0 || (monthDiff === 0 && currentDay < birthDay)) {
    age--;
  }

  return age >= 0 ? age : null;
};

export const validateDOBVal = (dateOfBirth) => {
  if (!dateOfBirth) {
    return 'Date of Birth is required';
  }

  const calculatedAge = calculateAge(dateOfBirth);
  if (calculatedAge === null) {
    const parsed = new Date(dateOfBirth);
    if (isNaN(parsed.getTime())) {
      return 'Please enter a valid Date of Birth';
    }
    if (parsed > new Date()) {
      return 'Date of Birth cannot be in the future';
    }
    return 'Please enter a valid Date of Birth';
  }

  if (calculatedAge < 16) {
    return 'You must be at least 16 years old to use MaxxFit';
  }
  if (calculatedAge > 100) {
    return 'Please enter a valid Date of Birth (maximum age is 100)';
  }

  return '';
};

export const validateAgeVal = (age) => {
  const ageVal = Number(age);
  if (age === undefined || age === null || age === '') {
    return 'Age is required';
  }
  if (isNaN(ageVal) || ageVal < 16 || ageVal > 100) {
    return 'Age must be between 16 and 100';
  }
  return '';
};

export const validateHeightVal = (height) => {
  const heightVal = Number(height);
  if (height === undefined || height === null || height === '') {
    return 'Height is required';
  }
  if (isNaN(heightVal) || heightVal < 100 || heightVal > 250) {
    return 'Height must be between 100 and 250 cm';
  }
  return '';
};

export const getPasswordState = (pwd) => {
  return {
    length: pwd ? pwd.length >= 8 : false,
    uppercase: pwd ? /[A-Z]/.test(pwd) : false,
    lowercase: pwd ? /[a-z]/.test(pwd) : false,
    number: pwd ? /\d/.test(pwd) : false,
    special: pwd ? /[\W_]/.test(pwd) : false,
  };
};

export const getMissingPasswordRequirements = (pwd) => {
  const state = getPasswordState(pwd || '');
  const missing = [];
  if (!state.length) missing.push('at least 8 characters');
  if (!state.uppercase) missing.push('one uppercase letter');
  if (!state.lowercase) missing.push('one lowercase letter');
  if (!state.number) missing.push('one number');
  return missing;
};

export const validatePasswordVal = (password) => {
  if (!password) {
    return 'Password is required';
  }
  const missing = getMissingPasswordRequirements(password);
  if (missing.length > 0) {
    return `Password requires: ${missing.join(', ')}`;
  }
  return '';
};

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

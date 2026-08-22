// -------------------------------------------------------------
// Unit Conversion & Formatting Utilities (Metric <-> Imperial)
// -------------------------------------------------------------

export const cmToFeetInches = (cm) => {
  if (cm === undefined || cm === null || cm === '' || isNaN(Number(cm))) {
    return { feet: '', inches: '' };
  }
  const cmVal = Number(cm);
  if (cmVal <= 0) return { feet: '', inches: '' };
  const totalInches = Math.round(cmVal / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { feet: String(feet), inches: String(inches) };
};

export const feetInchesToCm = (feet, inches) => {
  if ((feet === undefined || feet === '') && (inches === undefined || inches === '')) return '';
  const f = parseFloat(feet) || 0;
  const i = parseFloat(inches) || 0;
  if (f === 0 && i === 0 && feet !== '0' && inches !== '0') {
    return '';
  }
  const totalInches = (f * 12) + i;
  if (totalInches <= 0) return '';
  const cm = Math.round(totalInches * 2.54);
  return cm;
};

export const kgToLbs = (kg) => {
  if (kg === undefined || kg === null || kg === '' || isNaN(Number(kg))) {
    return '';
  }
  const kgVal = Number(kg);
  if (kgVal <= 0) return '';
  const lbs = Math.round((kgVal * 2.20462262) * 10) / 10;
  return lbs;
};

export const lbsToKg = (lbs) => {
  if (lbs === undefined || lbs === null || lbs === '' || isNaN(Number(lbs))) {
    return '';
  }
  const lbsVal = Number(lbs);
  if (lbsVal <= 0) return '';
  const kg = Math.round((lbsVal * 0.45359237) * 100) / 100;
  return kg;
};

export const formatHeight = (cm, heightUnit = 'cm') => {
  if (cm === undefined || cm === null || cm === '' || isNaN(Number(cm))) return '--';
  const cmVal = Number(cm);
  if (cmVal <= 0) return '--';

  if (heightUnit === 'ft_in' || heightUnit === 'imperial') {
    const { feet, inches } = cmToFeetInches(cmVal);
    if (!feet) return '--';
    const numInches = Number(inches);
    if (numInches === 0) return `${feet} ft`;
    return `${feet} ft ${inches} in`;
  }
  return `${Math.round(cmVal * 10) / 10} cm`;
};

export const formatWeight = (kg, weightUnit = 'kg') => {
  if (kg === undefined || kg === null || kg === '' || isNaN(Number(kg))) return '--';
  const kgVal = Number(kg);
  if (kgVal <= 0) return '--';

  if (weightUnit === 'lbs' || weightUnit === 'imperial') {
    const lbs = kgToLbs(kgVal);
    return `${lbs} lbs`;
  }
  return `${Math.round(kgVal * 10) / 10} kg`;
};

export const validateWeightVal = (weight, weightUnit = 'kg') => {
  if (weight === undefined || weight === null || weight === '') {
    return 'Weight is required';
  }
  const weightVal = Number(weight);
  if (isNaN(weightVal) || weightVal <= 0) {
    return 'Please enter a valid weight';
  }

  if (weightUnit === 'lbs' || weightUnit === 'imperial') {
    const kgEquivalent = lbsToKg(weightVal);
    if (kgEquivalent < 20 || kgEquivalent > 300) {
      return 'Weight must be between 44 and 660 lbs';
    }
    return '';
  }

  if (weightVal < 20 || weightVal > 300) {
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

export const validateHeightVal = (height, heightUnit = 'cm', imperialHeight = {}) => {
  if (heightUnit === 'ft_in' || heightUnit === 'imperial') {
    const feetStr = imperialHeight.feet !== undefined ? String(imperialHeight.feet).trim() : '';
    const inchesStr = imperialHeight.inches !== undefined ? String(imperialHeight.inches).trim() : '';

    if (!feetStr && !inchesStr) {
      return 'Height is required';
    }
    if (!feetStr) {
      return 'Height in feet is required';
    }
    const feetNum = Number(feetStr);
    if (isNaN(feetNum) || !Number.isInteger(feetNum) || feetNum < 1) {
      return 'Feet must be a valid positive integer';
    }

    const inchesNum = inchesStr === '' ? 0 : Number(inchesStr);
    if (isNaN(inchesNum) || inchesNum < 0 || inchesNum >= 12) {
      return 'Inches must be between 0 and 11.9';
    }

    const cmVal = feetInchesToCm(feetNum, inchesNum);
    if (!cmVal || isNaN(cmVal) || cmVal < 100 || cmVal > 250) {
      return 'Height must be between 3 ft 3 in and 8 ft 2 in (100–250 cm)';
    }
    return '';
  }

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

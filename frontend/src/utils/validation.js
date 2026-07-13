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

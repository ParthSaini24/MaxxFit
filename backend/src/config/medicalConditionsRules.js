const MEDICAL_CONDITIONS = {
  // Metabolic
  type_2_diabetes: {
    key: 'type_2_diabetes',
    label: 'Type 2 Diabetes',
    category: 'Metabolic',
    rules: {
      carbsAdjustment: { type: 'multiply', value: 0.85 }, // Reduce carbohydrates by 15% (Moderate carbs)
      fiberFloor: 35, // Prefer higher fiber
      tagsToAvoid: ['high_added_sugar'],
      tagsToPrioritize: ['low_gi', 'high_fiber']
    }
  },
  prediabetes: {
    key: 'prediabetes',
    label: 'Prediabetes',
    category: 'Metabolic',
    rules: {
      carbsAdjustment: { type: 'multiply', value: 0.90 }, // Moderate carbs
      fiberFloor: 30,
      tagsToAvoid: ['high_added_sugar'],
      tagsToPrioritize: ['low_gi', 'high_fiber']
    }
  },
  // Heart Health
  hypertension: {
    key: 'hypertension',
    label: 'Hypertension',
    category: 'Heart Health',
    rules: {
      tagsToPrioritize: ['low_sodium']
    }
  },
  high_cholesterol: {
    key: 'high_cholesterol',
    label: 'High Cholesterol',
    category: 'Heart Health',
    rules: {
      fatPercentOverride: 0.22, // Prefer lower fat
      fiberFloor: 32, // Soluble fiber focus
      tagsToPrioritize: ['healthy_fats', 'high_fiber'],
      tagsToAvoid: ['high_saturated_fat']
    }
  },
  // Digestive
  ibs: {
    key: 'ibs',
    label: 'IBS (Irritable Bowel Syndrome)',
    category: 'Digestive',
    rules: {
      tagsToPrioritize: ['fodmap_friendly']
    }
  },
  celiac_disease: {
    key: 'celiac_disease',
    label: 'Celiac Disease',
    category: 'Digestive',
    rules: {
      excludeIngredients: ['wheat', 'barley', 'rye', 'gluten'],
      tagsToPrioritize: ['gluten_free']
    }
  },
  lactose_intolerance: {
    key: 'lactose_intolerance',
    label: 'Lactose Intolerance',
    category: 'Digestive',
    rules: {
      excludeIngredients: ['milk', 'cheese', 'butter', 'cream', 'paneer', 'lactose', 'yogurt', 'curd']
    }
  },
  // Hormonal
  pcos: {
    key: 'pcos',
    label: 'PCOS',
    category: 'Hormonal',
    rules: {
      proteinAdjustment: 0.2, // Slightly higher protein multiplier (+0.2 g/kg)
      carbsAdjustment: { type: 'multiply', value: 0.85 }, // Moderate carbs
      fiberFloor: 30
    }
  },
  // Joint Health
  gout: {
    key: 'gout',
    label: 'Gout',
    category: 'Joint Health',
    rules: {
      excludeIngredients: ['spinach', 'mushroom', 'cauliflower', 'shellfish', 'anchovies', 'sardines', 'red meat', 'organ meat', 'yeast'], // high purine
      tagsToAvoid: ['high_purine']
    }
  },
  // Allergies
  nut_allergy: {
    key: 'nut_allergy',
    label: 'Nut Allergy',
    category: 'Allergies',
    rules: {
      excludeIngredients: ['peanut', 'almond', 'cashew', 'walnut', 'pistachio', 'hazelnut', 'nut']
    }
  },
  egg_allergy: {
    key: 'egg_allergy',
    label: 'Egg Allergy',
    category: 'Allergies',
    rules: {
      excludeIngredients: ['egg', 'eggetarian']
    }
  },
  seafood_allergy: {
    key: 'seafood_allergy',
    label: 'Seafood Allergy',
    category: 'Allergies',
    rules: {
      excludeIngredients: ['fish', 'prawn', 'crab', 'lobster', 'shrimp', 'squid', 'octopus', 'salmon', 'tuna', 'seafood']
    }
  },
  // Future Supervision-Required Conditions
  chronic_kidney_disease: {
    key: 'chronic_kidney_disease',
    label: 'Chronic Kidney Disease',
    category: 'Metabolic',
    requiresSupervision: true,
    warningMessage: 'Kidney disease requires individualized medical supervision. Automated nutrition targets are disabled to prevent complications. Please consult your physician or dietitian.'
  },
  // Other / Generic
  other: {
    key: 'other',
    label: 'Other / Not Listed',
    category: 'Other',
    rules: {}
  }
};

module.exports = { MEDICAL_CONDITIONS };

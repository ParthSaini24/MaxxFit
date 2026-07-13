const Food = require('../models/Food');

const indianFoods = [
  {
    name: 'Roti (Whole Wheat Flatbread)',
    category: 'Grains',
    calories: 120,
    protein: 4,
    carbs: 24,
    fat: 1,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '10 mins',
    ingredients: [
      '1/2 cup whole wheat flour',
      '2-3 tbsp water',
      'A pinch of salt'
    ],
    instructions: [
      'Knead the wheat flour with water and salt into a soft dough.',
      'Divide into small balls and roll flat using a rolling pin.',
      'Cook on a hot flat skillet (tawa) on both sides until brown spots appear.'
    ],
    servings: 1
  },
  {
    name: 'Cooked White Rice',
    category: 'Grains',
    calories: 130,
    protein: 2.7,
    carbs: 28,
    fat: 0.3,
    servingSize: 100,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '5 mins',
    ingredients: [
      '1/2 cup white rice',
      '1 cup water'
    ],
    instructions: [
      'Rinse the rice under running water until clean.',
      'Combine rice and water in a pot and bring to a boil.',
      'Cover with a lid, reduce heat to low, and simmer for 15 minutes.'
    ],
    servings: 1
  },
  {
    name: 'Dal Tadka',
    category: 'Lentils',
    calories: 150,
    protein: 7,
    carbs: 20,
    fat: 4.5,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '15 mins',
    ingredients: [
      '1/2 cup toor dal (split pigeon peas)',
      '1 tsp cumin seeds',
      '1 small onion, chopped',
      '1 tomato, chopped',
      '1 tsp ghee or oil',
      '1/2 tsp turmeric powder',
      'Salt to taste'
    ],
    instructions: [
      'Pressure cook the dal with turmeric, salt, and water until soft.',
      'In a pan, heat ghee and sauté cumin, onion, and tomato.',
      'Pour the tempering (tadka) into the cooked dal and stir.'
    ],
    servings: 1
  },
  {
    name: 'Paneer Tikka',
    category: 'Protein',
    calories: 260,
    protein: 18,
    carbs: 6,
    fat: 18,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '20 mins',
    ingredients: [
      '150g paneer, cubed',
      '2 tbsp thick plain curd',
      '1/2 tsp ginger-garlic paste',
      '1/2 tsp red chili powder & garam masala',
      '1 tsp oil'
    ],
    instructions: [
      'Whisk curd with spices, ginger-garlic paste, oil, and salt.',
      'Coat paneer cubes in the marinade and let rest for 15 mins.',
      'Grill or pan-fry until the edges are golden brown.'
    ],
    servings: 1
  },
  {
    name: 'Chicken Curry',
    category: 'Protein',
    calories: 220,
    protein: 22,
    carbs: 5,
    fat: 12,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'non-veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '25 mins',
    ingredients: [
      '150g chicken pieces',
      '1 onion, chopped',
      '1 tomato, pureed',
      '1 tsp ginger-garlic paste',
      '1 tsp chicken curry powder',
      '1 tsp oil'
    ],
    instructions: [
      'Sauté chopped onions and ginger-garlic paste in oil.',
      'Add tomato puree, chicken pieces, spices, and salt.',
      'Pour in 1/2 cup water, cover, and simmer for 20 mins until cooked.'
    ],
    servings: 1
  },
  {
    name: 'Masala Dosa',
    category: 'Breakfast',
    calories: 320,
    protein: 6,
    carbs: 55,
    fat: 8,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '15 mins',
    ingredients: [
      '1 cup fermented dosa batter',
      '1/2 cup spiced potato mash',
      '1 tsp oil'
    ],
    instructions: [
      'Spread dosa batter in circular motions on a hot griddle.',
      'Drizzle oil and cook on medium until crisp and golden.',
      'Place potato mash in center, fold, and serve.'
    ],
    servings: 1
  },
  {
    name: 'Idli',
    category: 'Breakfast',
    calories: 60,
    protein: 2,
    carbs: 12,
    fat: 0.2,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '10 mins',
    ingredients: [
      '1.5 cups fermented idli batter',
      'Oil to grease molds'
    ],
    instructions: [
      'Grease idli plates with oil and pour batter into molds.',
      'Steam in closed idli pot for 10-12 mins.',
      'Cool slightly, scoop out, and serve.'
    ],
    servings: 1
  },
  {
    name: 'Sambar',
    category: 'Lentils',
    calories: 80,
    protein: 3,
    carbs: 14,
    fat: 1.5,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '15 mins',
    ingredients: [
      '1/3 cup toor dal',
      '1/2 cup mixed vegetables',
      '1 tbsp sambar powder',
      '1 tsp tamarind paste',
      '1 tsp oil'
    ],
    instructions: [
      'Boil dal and vegetables with salt and turmeric.',
      'Stir in sambar powder and tamarind paste; simmer for 5 mins.',
      'Add tempered mustard seeds and curry leaves.'
    ],
    servings: 1
  },
  {
    name: 'Mixed Vegetable Curry',
    category: 'Vegetables',
    calories: 110,
    protein: 2.5,
    carbs: 15,
    fat: 5,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '20 mins',
    ingredients: [
      '1 cup mixed vegetables',
      '1 onion, chopped',
      '1 tomato, pureed',
      '1/2 tsp garam masala & turmeric',
      '1 tsp oil'
    ],
    instructions: [
      'Sauté onions, then cook with tomato puree and turmeric.',
      'Add vegetables and sauté for 2-3 mins.',
      'Add water and cook covered for 15 mins. Stir in garam masala.'
    ],
    servings: 1
  },
  {
    name: 'Chana Masala',
    category: 'Lentils',
    calories: 180,
    protein: 8,
    carbs: 28,
    fat: 4,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup boiled chickpeas',
      '1 onion, chopped',
      '1 tomato, chopped',
      '1 tsp ginger-garlic paste',
      '1 tsp chana masala powder',
      '1 tsp oil'
    ],
    instructions: [
      'Sauté onion and ginger-garlic paste, then cook tomatoes.',
      'Add chickpeas, chana masala powder, salt, and sauté.',
      'Add water and simmer covered for 10 minutes.'
    ],
    servings: 1
  },
  {
    name: 'Aloo Paratha',
    category: 'Breakfast',
    calories: 290,
    protein: 6,
    carbs: 48,
    fat: 9,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup whole wheat flour',
      '1 small boiled potato, mashed',
      '1/4 tsp cumin powder & garam masala',
      '1 tsp oil or ghee'
    ],
    instructions: [
      'Mix potato stuffing with spices and salt.',
      'Stuff inside wheat dough ball, seal, and roll flat.',
      'Cook on skillet, brushing with oil/ghee, until golden.'
    ],
    servings: 1
  },
  {
    name: 'Butter Naan',
    category: 'Grains',
    calories: 310,
    protein: 8,
    carbs: 52,
    fat: 8,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'veg',
    isSeed: true,
    isHealthy: false,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup refined flour (maida)',
      '1 tbsp yogurt',
      'A pinch of baking soda',
      '1 tsp butter'
    ],
    instructions: [
      'Knead flour with yogurt, soda, salt, and water.',
      'Roll into oval shape.',
      'Cook on a hot skillet, flip, and brush with butter.'
    ],
    servings: 1
  },
  {
    name: 'Tandoori Chicken',
    category: 'Protein',
    calories: 240,
    protein: 30,
    carbs: 2,
    fat: 12,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'non-veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '25 mins',
    ingredients: [
      '150g chicken pieces',
      '2 tbsp yogurt',
      '1 tsp tandoori masala',
      '1 tsp oil'
    ],
    instructions: [
      'Marinate chicken pieces in yogurt and tandoori masala for 30 mins.',
      'Preheat oven or airfryer to 200C.',
      'Grill for 18-20 mins until cooked through and slightly charred.'
    ],
    servings: 1
  },
  {
    name: 'Egg Bhurji',
    category: 'Protein',
    calories: 170,
    protein: 12,
    carbs: 3,
    fat: 12,
    servingSize: 100,
    servingUnit: 'g',
    dietType: 'eggetarian',
    isSeed: true,
    isHealthy: true,
    prepTime: '10 mins',
    ingredients: [
      '2 eggs',
      '1 small onion, chopped',
      '1 green chili, chopped',
      '1 tsp oil or butter'
    ],
    instructions: [
      'Sauté onions and chili in oil until soft.',
      'Pour in whisked eggs with salt and turmeric.',
      'Stir continuously on medium heat until scrambled and cooked.'
    ],
    servings: 1
  },
  {
    name: 'Moong Dal Khichdi',
    category: 'Grains',
    calories: 180,
    protein: 6,
    carbs: 34,
    fat: 3.5,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '15 mins',
    ingredients: [
      '1/4 cup yellow moong dal',
      '1/4 cup rice',
      '1 tsp ghee',
      '1/2 tsp cumin seeds'
    ],
    instructions: [
      'Pressure cook dal and rice together with turmeric, salt, and water.',
      'Heat ghee in a pan and temper cumin seeds.',
      'Pour ghee into khichdi and mix.'
    ],
    servings: 1
  },
  {
    name: 'Poha',
    category: 'Breakfast',
    calories: 180,
    protein: 3,
    carbs: 36,
    fat: 3,
    servingSize: 100,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '10 mins',
    ingredients: [
      '1 cup flattened rice (poha)',
      '1 onion, chopped',
      '2 tbsp peanuts',
      '1/4 tsp turmeric',
      '1 tsp mustard seeds & oil'
    ],
    instructions: [
      'Wash and drain poha. Set aside.',
      'Sauté mustard seeds, peanuts, and onions in oil.',
      'Stir in turmeric, salt, and poha; cover and steam for 2 mins.'
    ],
    servings: 1
  },
  {
    name: 'Upma',
    category: 'Breakfast',
    calories: 210,
    protein: 4,
    carbs: 38,
    fat: 4.5,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '15 mins',
    ingredients: [
      '1/2 cup semolina (suji)',
      '1 small onion, chopped',
      '1 tsp mustard seeds',
      '1 tsp oil'
    ],
    instructions: [
      'Dry roast semolina until aromatic. Set aside.',
      'Sauté mustard seeds and onions in oil, then add 1.25 cups water and salt; bring to boil.',
      'Gradually stir in semolina, cooking covered on low for 2 mins.'
    ],
    servings: 1
  },
  {
    name: 'Curd (Plain Dahi)',
    category: 'Dairy',
    calories: 60,
    protein: 3.2,
    carbs: 4.5,
    fat: 3,
    servingSize: 100,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Samosa',
    category: 'Snacks',
    calories: 260,
    protein: 4,
    carbs: 32,
    fat: 13,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: false,
    prepTime: '25 mins',
    ingredients: [
      '1/2 cup maida',
      '1 potato, boiled and diced',
      '2 tbsp green peas',
      'Oil for deep frying'
    ],
    instructions: [
      'Knead maida into a firm dough.',
      'Stuff rolled dough cone with potato, peas, and spices.',
      'Deep fry in medium hot oil until golden brown.'
    ],
    servings: 1
  },
  {
    name: 'Gulab Jamun',
    category: 'Snacks',
    calories: 150,
    protein: 2,
    carbs: 28,
    fat: 4,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'veg',
    isSeed: true,
    isHealthy: false,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup milk powder',
      '1 tbsp flour',
      '1 cup sugar & water',
      'Oil for deep frying'
    ],
    instructions: [
      'Knead milk powder and flour into soft balls.',
      'Deep fry on low heat until dark golden.',
      'Soak in cardamom-scented sugar syrup for 1 hour.'
    ],
    servings: 1
  },
  {
    name: 'Whey Protein Shake',
    category: 'Protein',
    calories: 120,
    protein: 24,
    carbs: 3,
    fat: 1.5,
    servingSize: 1,
    servingUnit: 'scoop',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: true,
    prepTime: '2 mins',
    ingredients: [
      '1 scoop whey protein powder',
      '250ml water or milk'
    ],
    instructions: [
      'Fill a shaker cup with water or milk.',
      'Add one scoop of protein powder.',
      'Shake vigorously until smooth.'
    ],
    servings: 1
  },
  {
    name: 'Oats in Milk',
    category: 'Breakfast',
    calories: 230,
    protein: 10,
    carbs: 36,
    fat: 5,
    servingSize: 200,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '5 mins',
    ingredients: [
      '1/2 cup rolled oats',
      '200ml milk'
    ],
    instructions: [
      'Combine oats and milk in a pot.',
      'Simmer on medium heat for 3-4 minutes.',
      'Serve warm.'
    ],
    servings: 1
  },
  {
    name: 'Almonds',
    category: 'Snacks',
    calories: 160,
    protein: 6,
    carbs: 6,
    fat: 14,
    servingSize: 10,
    servingUnit: 'pieces',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Banana',
    category: 'Fruits',
    calories: 90,
    protein: 1.1,
    carbs: 23,
    fat: 0.3,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Apple',
    category: 'Fruits',
    calories: 52,
    protein: 0.3,
    carbs: 14,
    fat: 0.2,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Skimmed Milk',
    category: 'Dairy',
    calories: 35,
    protein: 3.4,
    carbs: 4.8,
    fat: 0.1,
    servingSize: 100,
    servingUnit: 'ml',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Whole Milk',
    category: 'Dairy',
    calories: 62,
    protein: 3.2,
    carbs: 4.7,
    fat: 3.5,
    servingSize: 100,
    servingUnit: 'ml',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Chapati (with Ghee)',
    category: 'Grains',
    calories: 140,
    protein: 4,
    carbs: 24,
    fat: 3,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '10 mins',
    ingredients: [
      '1/2 cup wheat flour',
      '2-3 tbsp water',
      '1/2 tsp ghee'
    ],
    instructions: [
      'Knead flour and water into soft dough.',
      'Roll flat and cook on skillet.',
      'Brush with ghee and serve.'
    ],
    servings: 1
  },
  {
    name: 'Chapati (without Ghee)',
    category: 'Grains',
    calories: 115,
    protein: 4,
    carbs: 24,
    fat: 0.5,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    preferenceWeight: 3,
    prepTime: '10 mins',
    ingredients: [
      '1/2 cup wheat flour',
      '2-3 tbsp water'
    ],
    instructions: [
      'Knead flour and water into soft dough.',
      'Roll flat and cook on skillet.',
      'Serve hot without brushing any fat or ghee.'
    ],
    servings: 1
  },
  {
    name: 'Palak Paneer',
    category: 'Vegetables',
    calories: 190,
    protein: 10,
    carbs: 8,
    fat: 13,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '20 mins',
    ingredients: [
      '100g paneer, cubed',
      '2 cups spinach leaves',
      '1 onion, chopped',
      '1 tsp ginger-garlic paste'
    ],
    instructions: [
      'Blanch spinach, then puree.',
      'Sauté onions and ginger-garlic paste, then cook with puree.',
      'Add paneer cubes and simmer for 2 mins.'
    ],
    servings: 1
  },
  {
    name: 'Fish Curry',
    category: 'Protein',
    calories: 180,
    protein: 20,
    carbs: 4,
    fat: 9,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'non-veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '20 mins',
    ingredients: [
      '150g fish fillets',
      '1/2 cup coconut milk',
      '1 onion, chopped',
      '1 tsp fish curry powder'
    ],
    instructions: [
      'Sauté onions and spices, then add coconut milk to simmer.',
      'Gently slide in fish fillets.',
      'Simmer on low for 8-10 mins until cooked.'
    ],
    servings: 1
  },
  {
    name: 'Egg Curry (2 eggs)',
    category: 'Protein',
    calories: 240,
    protein: 13,
    carbs: 6,
    fat: 18,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'eggetarian',
    isSeed: true,
    isHealthy: true,
    prepTime: '15 mins',
    ingredients: [
      '2 boiled eggs',
      '1 onion, chopped',
      '1 tomato, pureed',
      '1/2 tsp garam masala'
    ],
    instructions: [
      'Peel and prick boiled eggs.',
      'Sauté onions and cook with tomato puree and spices.',
      'Add eggs and simmer for 5 mins.'
    ],
    servings: 1
  },
  {
    name: 'Peanut Butter',
    category: 'Snacks',
    calories: 94,
    protein: 3.8,
    carbs: 3,
    fat: 8,
    servingSize: 1,
    servingUnit: 'tbsp',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Green Salad (Plain)',
    category: 'Vegetables',
    calories: 20,
    protein: 0.8,
    carbs: 4,
    fat: 0.1,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '5 mins',
    ingredients: [
      '1 cup lettuce',
      '1/2 cucumber, sliced',
      '1/2 tomato, sliced',
      '1 tsp lemon juice'
    ],
    instructions: [
      'Wash and slice all vegetables.',
      'Toss in a bowl with lemon juice, salt, and pepper.'
    ],
    servings: 1
  },
  {
    name: 'Roasted Chana',
    category: 'Snacks',
    calories: 120,
    protein: 6,
    carbs: 20,
    fat: 2,
    servingSize: 30,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Raita (Cucumber/Onion)',
    category: 'Dairy',
    calories: 45,
    protein: 2.5,
    carbs: 4,
    fat: 2,
    servingSize: 100,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    prepTime: '5 mins',
    ingredients: [
      '1/2 cup plain curd',
      '1/4 cup grated cucumber',
      '1 tbsp chopped onion',
      'A pinch of cumin powder'
    ],
    instructions: [
      'Whisk curd, then stir in cucumber and onion.',
      'Season with salt and cumin powder; serve cold.'
    ],
    servings: 1
  },
  {
    name: 'Mango Lassi',
    category: 'Snacks',
    calories: 250,
    protein: 6,
    carbs: 45,
    fat: 5,
    servingSize: 1,
    servingUnit: 'glass',
    dietType: 'veg',
    isSeed: true,
    isHealthy: false,
    isSupplement: false,
    prepTime: '5 mins',
    ingredients: [
      '1/2 cup mango pulp',
      '1/2 cup plain yogurt',
      '2 tbsp sugar',
      '1/4 cup milk'
    ],
    instructions: [
      'Add all ingredients to a blender.',
      'Blend on high until smooth and frothy.',
      'Serve chilled.'
    ],
    servings: 1
  },
  {
    name: 'Banana Yogurt Smoothie',
    category: 'Breakfast',
    calories: 180,
    protein: 8,
    carbs: 32,
    fat: 2.5,
    servingSize: 1,
    servingUnit: 'glass',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '5 mins',
    ingredients: [
      '1 ripe banana',
      '1/2 cup plain curd',
      '1/4 cup water or milk',
      'A pinch of cardamom powder'
    ],
    instructions: [
      'Peel and slice the banana.',
      'Blend with curd, liquid, and cardamom until smooth.',
      'Pour and serve fresh.'
    ],
    servings: 1
  },
  {
    name: 'Shrikhand (Saffron/Cardamom)',
    category: 'Snacks',
    calories: 270,
    protein: 6,
    carbs: 42,
    fat: 8,
    servingSize: 1,
    servingUnit: 'bowl',
    dietType: 'veg',
    isSeed: true,
    isHealthy: false,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1 cup hung curd',
      '4 tbsp powdered sugar',
      'A pinch of saffron & cardamom'
    ],
    instructions: [
      'Dissolve saffron in 1 tsp warm milk.',
      'Beat hung curd and sugar in a bowl until smooth.',
      'Fold in saffron milk and cardamom powder, chill, and serve.'
    ],
    servings: 1
  },
  {
    name: 'Greek Yogurt (Plain)',
    category: 'Dairy',
    calories: 100,
    protein: 15,
    carbs: 5,
    fat: 2,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Pakora Kadhi',
    category: 'Lentils',
    calories: 220,
    protein: 6,
    carbs: 22,
    fat: 12,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: false,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup sour curd',
      '3 tbsp besan',
      '4 fried gram flour pakoras',
      '1 tsp mustard seeds & spices'
    ],
    instructions: [
      'Whisk curd, besan, salt, and water to make a thin batter.',
      'Simmer batter until thickened, then stir in fried pakoras.',
      'Add tempered spices and mustard seeds.'
    ],
    servings: 1
  },
  {
    name: 'Handvo (Savory Lentil Cake)',
    category: 'Breakfast',
    calories: 180,
    protein: 6,
    carbs: 26,
    fat: 6,
    servingSize: 100,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1 cup fermented handvo batter',
      '1/4 cup grated bottle gourd',
      '1 tsp sesame seeds & mustard seeds',
      '1 tsp oil'
    ],
    instructions: [
      'Mix handvo batter with bottle gourd and spices.',
      'Pour into a pan, sprinkle sesame/mustard seeds, and cover.',
      'Cook on low heat until crusty and golden on both sides.'
    ],
    servings: 1
  },
  {
    name: 'Dhokla (Steamed)',
    category: 'Breakfast',
    calories: 120,
    protein: 4,
    carbs: 22,
    fat: 2,
    servingSize: 2,
    servingUnit: 'pieces',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1 cup besan (gram flour)',
      '1/2 tsp fruit salt (eno)',
      '1 tsp oil',
      '1 tsp mustard seeds & green chilies'
    ],
    instructions: [
      'Mix besan, water, salt, and oil into a smooth batter, then stir in fruit salt.',
      'Pour into a greased pan and steam for 12-15 mins.',
      'Cut into squares, temper with mustard seeds and green chilies.'
    ],
    servings: 1
  },
  {
    name: 'Mixed Sprouts Usal',
    category: 'Lentils',
    calories: 140,
    protein: 8,
    carbs: 22,
    fat: 3,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1 cup mixed sprouted beans',
      '1 onion, chopped',
      '1/2 tsp goda masala (or garam masala)',
      '1 tsp oil & mustard seeds'
    ],
    instructions: [
      'Boil the sprouted beans until cooked but not mushy.',
      'Sauté onions and mustard seeds in oil, then add spices and sprouts.',
      'Add 1/4 cup water, simmer for 5 mins, and serve.'
    ],
    servings: 1
  },
  {
    name: 'Protein Laddoo (Nuts & Seeds)',
    category: 'Snacks',
    calories: 150,
    protein: 5,
    carbs: 14,
    fat: 8,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1/2 cup roasted dal flour',
      '1/4 cup mixed nuts & seeds',
      '2 tbsp dates or jaggery',
      '1 tsp ghee'
    ],
    instructions: [
      'Blend roasted dal flour, nuts, seeds, and dates into a coarse mix.',
      'Add warmed ghee and mix well.',
      'Press tightly and roll into small round laddoos.'
    ],
    servings: 1
  },
  {
    name: 'Soya Milk (Plain)',
    category: 'Dairy',
    calories: 80,
    protein: 7,
    carbs: 4,
    fat: 4,
    servingSize: 1,
    servingUnit: 'glass',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Soya Chunks Curry',
    category: 'Protein',
    calories: 170,
    protein: 18,
    carbs: 12,
    fat: 5,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1 cup soya chunks',
      '1 onion, chopped',
      '1 tomato, pureed',
      '1/2 tsp garam masala & ginger-garlic paste'
    ],
    instructions: [
      'Soak soya chunks in hot water for 10 mins, then squeeze dry.',
      'Sauté onions and ginger-garlic paste, then cook tomato and spices.',
      'Stir in soya chunks and 1/2 cup water; simmer for 8 mins.'
    ],
    servings: 1
  },
  {
    name: 'Mushroom Paneer Stir-fry',
    category: 'Protein',
    calories: 190,
    protein: 12,
    carbs: 6,
    fat: 13,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '100g paneer, cubed',
      '1/2 cup mushrooms, sliced',
      '1/2 bell pepper, sliced',
      '1 tsp olive oil & black pepper'
    ],
    instructions: [
      'Heat oil in a pan and sauté mushrooms and peppers on high.',
      'Add paneer cubes, salt, and black pepper.',
      'Stir-fry for 3-4 mins and serve.'
    ],
    servings: 1
  },
  {
    name: 'Roasted Makhana',
    category: 'Snacks',
    calories: 110,
    protein: 3,
    carbs: 22,
    fat: 1,
    servingSize: 30,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '5 mins',
    ingredients: [
      '1 cup makhana (foxnuts)',
      '1/2 tsp ghee',
      'A pinch of turmeric & chat masala'
    ],
    instructions: [
      'Heat ghee in a pan on low heat.',
      'Add makhana and roast until crispy (approx. 5 mins).',
      'Sprinkle spices, toss well, and serve.'
    ],
    servings: 1
  },
  {
    name: 'Dal Palak',
    category: 'Lentils',
    calories: 120,
    protein: 6,
    carbs: 16,
    fat: 4,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1/2 cup yellow lentils',
      '1 cup spinach, chopped',
      '1/2 tsp cumin seeds & oil'
    ],
    instructions: [
      'Boil lentils with turmeric and salt.',
      'Add chopped spinach and simmer for 5 mins.',
      'Temper with hot oil and cumin seeds.'
    ],
    servings: 1
  },
  {
    name: 'Dal Makhani',
    category: 'Lentils',
    calories: 250,
    protein: 9,
    carbs: 24,
    fat: 13,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '25 mins',
    ingredients: [
      '1/2 cup black urad dal',
      '1 tbsp red kidney beans (rajma)',
      '1 tbsp butter & cream',
      '1/2 cup tomato puree'
    ],
    instructions: [
      'Boil soaked dal and rajma until very soft.',
      'Sauté onion and ginger-garlic, add tomato puree and cook.',
      'Add cooked dal, butter, and cream; simmer on low for 15 mins.'
    ],
    servings: 1
  },
  {
    name: 'Medu Vada',
    category: 'Breakfast',
    calories: 240,
    protein: 6,
    carbs: 24,
    fat: 13,
    servingSize: 2,
    servingUnit: 'pieces',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: false,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup split black gram (urad dal)',
      '1 green chili, chopped',
      'Oil for deep frying'
    ],
    instructions: [
      'Grind soaked urad dal with minimal water to a fluffy batter.',
      'Mix in salt, curry leaves, and green chili.',
      'Shape into donuts and deep fry in hot oil until crisp.'
    ],
    servings: 1
  },
  {
    name: 'Dal Dhokli',
    category: 'Grains',
    calories: 220,
    protein: 8,
    carbs: 38,
    fat: 4,
    servingSize: 200,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1/3 cup toor dal',
      '1/2 cup whole wheat flour',
      '1/2 tsp turmeric & oil'
    ],
    instructions: [
      'Cook dal with turmeric, salt, and water.',
      'Roll wheat dough flat and cut into diamond squares (dhokli).',
      'Gently drop dhokli pieces into boiling dal; simmer for 10 mins.'
    ],
    servings: 1
  },
  {
    name: 'Chole Bhature',
    category: 'Breakfast',
    calories: 620,
    protein: 12,
    carbs: 75,
    fat: 30,
    servingSize: 1,
    servingUnit: 'plate',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: false,
    isSupplement: false,
    prepTime: '30 mins',
    ingredients: [
      '1/2 cup boiled chickpeas (chole)',
      '1 cup maida (refined flour)',
      '1 tsp chole masala powder',
      'Oil for deep frying'
    ],
    instructions: [
      'Knead maida with yogurt/water and roll into circles; deep fry to puff.',
      'Sauté onions and tomatoes, add chole and spices.',
      'Simmer chole in gravy and serve hot with fried bhature.'
    ],
    servings: 1
  },
  {
    name: 'Rajma Masala',
    category: 'Lentils',
    calories: 160,
    protein: 8,
    carbs: 26,
    fat: 3,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup boiled kidney beans (rajma)',
      '1 onion, chopped',
      '1 tomato, pureed',
      '1/2 tsp garam masala'
    ],
    instructions: [
      'Sauté onions and ginger-garlic paste.',
      'Add tomato puree, salt, and spices; cook until oil separates.',
      'Add boiled rajma with its water; simmer covered for 10 mins.'
    ],
    servings: 1
  },
  {
    name: 'Lobiya Curry',
    category: 'Lentils',
    calories: 150,
    protein: 8,
    carbs: 24,
    fat: 3,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup boiled black-eyed peas',
      '1 onion, chopped',
      '1 tomato, pureed',
      '1/2 tsp cumin seeds & oil'
    ],
    instructions: [
      'Sauté onions and spices in oil.',
      'Pour in tomato puree and cook.',
      'Stir in black-eyed peas and simmer for 10 mins.'
    ],
    servings: 1
  },
  {
    name: 'Tofu Stir-fry',
    category: 'Protein',
    calories: 130,
    protein: 10,
    carbs: 5,
    fat: 8,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '150g firm tofu, cubed',
      '1/2 cup bell peppers, sliced',
      '1 tsp soy sauce',
      '1 tsp sesame oil'
    ],
    instructions: [
      'Pan-sear tofu cubes in sesame oil until golden; remove.',
      'Sauté bell peppers on high heat for 2 mins.',
      'Toss tofu back with soy sauce, pepper, and serve.'
    ],
    servings: 1
  },
  {
    name: 'Dahi Vada',
    category: 'Snacks',
    calories: 220,
    protein: 7,
    carbs: 24,
    fat: 10,
    servingSize: 2,
    servingUnit: 'pieces',
    dietType: 'veg',
    isSeed: true,
    isHealthy: false,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup urad dal batter',
      '1/2 cup plain curd',
      '1 tbsp sweet tamarind chutney',
      'Oil for deep frying'
    ],
    instructions: [
      'Deep fry dal batter spoonfuls into vadas; soak in warm water for 10 mins, then squeeze.',
      'Whisk curd with salt and sugar.',
      'Place vadas on plate, cover with whisked curd, and drizzle sweet tamarind chutney.'
    ],
    servings: 1
  },
  {
    name: 'Protein Nut Lassi',
    category: 'Snacks',
    calories: 220,
    protein: 12,
    carbs: 18,
    fat: 10,
    servingSize: 1,
    servingUnit: 'glass',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '5 mins',
    ingredients: [
      '1/2 cup plain Greek curd',
      '1/4 cup water',
      '10 almonds & walnuts, crushed',
      '1 tsp stevia or honey'
    ],
    instructions: [
      'Add curd, water, sweetner, and nuts to a blender.',
      'Blend until frothy and smooth.',
      'Pour and serve chilled.'
    ],
    servings: 1
  },
  {
    name: 'Curd Rice',
    category: 'Grains',
    calories: 190,
    protein: 5,
    carbs: 32,
    fat: 4,
    servingSize: 200,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '10 mins',
    ingredients: [
      '1/2 cup cooked soft rice',
      '1/2 cup plain curd',
      '1/2 tsp mustard seeds',
      '1 tsp oil & curry leaves'
    ],
    instructions: [
      'Mix soft cooked rice and curd together with salt.',
      'Heat oil in a small pan, crackle mustard seeds, and sauté curry leaves.',
      'Stir the tempering into the curd rice and mix well.'
    ],
    servings: 1
  },
  {
    name: 'Roasted Peanuts (Masala)',
    category: 'Snacks',
    calories: 170,
    protein: 7,
    carbs: 6,
    fat: 14,
    servingSize: 30,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '5 mins',
    ingredients: [
      '30g raw peanuts',
      '1/4 tsp chaat masala & chili powder'
    ],
    instructions: [
      'Dry roast peanuts in a pan until crispy.',
      'Sprinkle chaat masala and chili powder while hot.',
      'Cool and serve.'
    ],
    servings: 1
  },
  {
    name: 'Mixed Nuts Trail Mix',
    category: 'Snacks',
    calories: 180,
    protein: 6,
    carbs: 7,
    fat: 15,
    servingSize: 30,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '',
    ingredients: [],
    instructions: [],
    servings: 1
  },
  {
    name: 'Chia Pudding',
    category: 'Breakfast',
    calories: 140,
    protein: 4,
    carbs: 15,
    fat: 7,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '5 mins',
    ingredients: [
      '2 tbsp chia seeds',
      '1/2 cup almond milk',
      '1 tsp honey or maple syrup'
    ],
    instructions: [
      'Mix chia seeds, almond milk, and sweetener in a jar.',
      'Let sit for 5 mins, stir again, then cover.',
      'Refrigerate overnight to thicken before serving.'
    ],
    servings: 1
  },
  {
    name: 'Flaxseed Laddoo',
    category: 'Snacks',
    calories: 140,
    protein: 4,
    carbs: 12,
    fat: 9,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1/2 cup flaxseeds',
      '1/4 cup mixed nuts',
      '2 tbsp jaggery powder',
      '1 tsp ghee'
    ],
    instructions: [
      'Dry roast flaxseeds until they crackle; cool and grind coarsely.',
      'Warm ghee and dissolve jaggery powder.',
      'Mix ground flaxseeds, nuts, and jaggery together and roll into laddoos.'
    ],
    servings: 1
  },
  {
    name: 'Almond Milk Shake',
    category: 'Snacks',
    calories: 160,
    protein: 5,
    carbs: 18,
    fat: 8,
    servingSize: 1,
    servingUnit: 'glass',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '5 mins',
    ingredients: [
      '1 glass unsweetened almond milk',
      '3 soaked dates, pitted',
      '5 almonds'
    ],
    instructions: [
      'Add almond milk, pitted dates, and almonds to a blender.',
      'Blend on high speed until completely smooth.',
      'Pour and serve chilled.'
    ],
    servings: 1
  },
  {
    name: 'Moong Dal Chilla',
    category: 'Breakfast',
    calories: 130,
    protein: 6,
    carbs: 22,
    fat: 2,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1/2 cup yellow moong dal batter',
      '1 tbsp chopped coriander',
      '1 tsp oil'
    ],
    instructions: [
      'Pour dal batter onto a hot non-stick pan and spread into a thin circle.',
      'Drizzle a brush of oil and cook on medium.',
      'Flip and cook both sides until golden brown.'
    ],
    servings: 1
  },
  {
    name: 'Sprouted Moong Salad',
    category: 'Vegetables',
    calories: 90,
    protein: 6,
    carbs: 16,
    fat: 0.5,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '5 mins',
    ingredients: [
      '1 cup sprouted moong beans',
      '1/4 cup chopped onion & tomato',
      '1 tsp lemon juice & salt'
    ],
    instructions: [
      'Steam sprouted moong for 3 mins (optional, or use raw).',
      'Toss with chopped onions, tomatoes, and salt.',
      'Squeeze lemon juice, mix, and serve fresh.'
    ],
    servings: 1
  },
  {
    name: 'Pesarattu (Green Gram Crepe)',
    category: 'Breakfast',
    calories: 140,
    protein: 7,
    carbs: 24,
    fat: 2.5,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1/2 cup green gram (whole moong) batter',
      '1 tsp oil',
      '1 tbsp chopped ginger & onion'
    ],
    instructions: [
      'Spread moong batter into a thin crepe on hot griddle.',
      'Sprinkle ginger and onion on top; drizzle oil.',
      'Cook on medium-low until crispy and flip.'
    ],
    servings: 1
  },
  {
    name: 'Quinoa Khichdi',
    category: 'Grains',
    calories: 190,
    protein: 8,
    carbs: 32,
    fat: 3.5,
    servingSize: 200,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1/4 cup quinoa',
      '1/4 cup yellow moong dal',
      '1/4 tsp turmeric',
      '1 tsp ghee'
    ],
    instructions: [
      'Wash quinoa and dal thoroughly.',
      'Pressure cook together with turmeric, salt, and 2 cups of water for 3 whistles.',
      'Stir in ghee and serve warm.'
    ],
    servings: 1
  },
  {
    name: 'Millet Khichdi',
    category: 'Grains',
    calories: 180,
    protein: 6,
    carbs: 34,
    fat: 3,
    servingSize: 200,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1/4 cup foxtail millet',
      '1/4 cup moong dal',
      '1 tsp oil & cumin seeds'
    ],
    instructions: [
      'Wash millet and dal.',
      'Pressure cook with salt, turmeric, and 2.5 cups of water.',
      'Heat oil, splutter cumin, and stir into the cooked khichdi.'
    ],
    servings: 1
  },
  {
    name: 'Vegetable Soya Khichdi',
    category: 'Grains',
    calories: 210,
    protein: 12,
    carbs: 34,
    fat: 4,
    servingSize: 200,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1/4 cup rice & dal mix',
      '1/4 cup soya chunks, soaked',
      '1/4 cup mixed veggies',
      '1 tsp oil'
    ],
    instructions: [
      'Sauté veggies and soya chunks in oil.',
      'Add washed rice, dal, salt, and water.',
      'Pressure cook for 3 whistles and serve.'
    ],
    servings: 1
  },
  {
    name: 'Paneer Paratha',
    category: 'Grains',
    calories: 280,
    protein: 10,
    carbs: 36,
    fat: 10,
    servingSize: 1,
    servingUnit: 'piece',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup wheat flour',
      '50g paneer, grated',
      '1/4 tsp cumin powder & oil'
    ],
    instructions: [
      'Mix paneer with salt and cumin powder.',
      'Stuff inside a wheat dough ball and roll flat.',
      'Cook on a hot pan, brush with oil, until golden.'
    ],
    servings: 1
  },
  {
    name: 'Aloo Paneer Sabzi',
    category: 'Protein',
    calories: 200,
    protein: 8,
    carbs: 18,
    fat: 11,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '100g paneer cubes',
      '1 small potato, diced',
      '1/2 cup tomato puree',
      '1 tsp oil'
    ],
    instructions: [
      'Sauté potatoes and paneer cubes in oil until light brown; remove.',
      'Cook tomato puree and spices until thick.',
      'Add paneer, potatoes, 1/4 cup water, and simmer covered for 8 mins.'
    ],
    servings: 1
  },
  {
    name: 'Avial',
    category: 'Vegetables',
    calories: 150,
    protein: 3,
    carbs: 14,
    fat: 9,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1 cup mixed vegetables',
      '2 tbsp grated coconut',
      '2 tbsp yogurt',
      '1 tsp coconut oil & curry leaves'
    ],
    instructions: [
      'Boil mixed vegetables with salt and turmeric.',
      'Grind grated coconut with green chili, then stir into the boiled veggies.',
      'Turn off heat, mix in yogurt, coconut oil, and curry leaves.'
    ],
    servings: 1
  },
  {
    name: 'Gatte Ki Sabzi',
    category: 'Protein',
    calories: 210,
    protein: 7,
    carbs: 20,
    fat: 11,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '20 mins',
    ingredients: [
      '1/2 cup besan',
      '1/2 cup yogurt',
      '1/2 tsp red chili & coriander powder',
      '1 tsp oil'
    ],
    instructions: [
      'Knead besan with spices and oil, roll into cylinders, and boil in water; slice into dumplings.',
      'Whisk yogurt with spices.',
      'Heat oil, add yogurt mix, simmer, add besan dumplings, and cook for 8 mins.'
    ],
    servings: 1
  },
  {
    name: 'Baingan Bharta',
    category: 'Vegetables',
    calories: 110,
    protein: 2,
    carbs: 12,
    fat: 6,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1 large eggplant (baingan)',
      '1 onion, chopped',
      '1 tomato, chopped',
      '1 tsp oil'
    ],
    instructions: [
      'Roast eggplant over direct flame until skin chars; peel and mash.',
      'Sauté onions and tomatoes in oil.',
      'Add mashed eggplant, salt, chili powder, and cook for 5 mins.'
    ],
    servings: 1
  },
  {
    name: 'Undhiyu',
    category: 'Vegetables',
    calories: 260,
    protein: 6,
    carbs: 28,
    fat: 14,
    servingSize: 150,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '30 mins',
    ingredients: [
      '1.5 cups mixed root vegetables',
      '2 tbsp grated coconut',
      '1 tsp sesame & mustard seeds',
      '1 tbsp oil'
    ],
    instructions: [
      'Cut root vegetables into cubes.',
      'Toss vegetables with oil, coconut, and spices.',
      'Slow cook in a closed pot or pressure cooker on low for 25 mins.'
    ],
    servings: 1
  },
  {
    name: 'Paneer Quinoa Bowl',
    category: 'Protein',
    calories: 260,
    protein: 14,
    carbs: 26,
    fat: 11,
    servingSize: 200,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1/2 cup cooked quinoa',
      '80g grilled paneer cubes',
      '1/4 cup mixed chopped vegetables'
    ],
    instructions: [
      'Place cooked quinoa at the base of a bowl.',
      'Top with grilled paneer cubes and raw chopped vegetables.',
      'Season with salt, lemon juice, and serve.'
    ],
    servings: 1
  },
  {
    name: 'Soya Fried Rice',
    category: 'Grains',
    calories: 240,
    protein: 12,
    carbs: 36,
    fat: 5,
    servingSize: 200,
    servingUnit: 'g',
    dietType: 'vegan',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '15 mins',
    ingredients: [
      '1/2 cup cooked white rice',
      '1/2 cup soya chunks, soaked and chopped',
      '1/4 cup chopped veggies',
      '1 tsp soy sauce & oil'
    ],
    instructions: [
      'Sauté soya chunks and veggies on high heat in oil.',
      'Add cooked rice and soy sauce.',
      'Stir fry together for 3 mins and serve.'
    ],
    servings: 1
  },
  {
    name: 'Overnight Oats (Yogurt/Chia)',
    category: 'Breakfast',
    calories: 260,
    protein: 10,
    carbs: 34,
    fat: 9,
    servingSize: 200,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '5 mins',
    ingredients: [
      '1/2 cup rolled oats',
      '1/2 cup plain yogurt',
      '1 tsp chia seeds & honey'
    ],
    instructions: [
      'Stir oats, yogurt, chia seeds, and honey in a jar.',
      'Refrigerate overnight.',
      'Stir and serve chilled next morning.'
    ],
    servings: 1
  },
  {
    name: 'Smoothie Bowl (Paneer/Yogurt)',
    category: 'Breakfast',
    calories: 280,
    protein: 15,
    carbs: 24,
    fat: 14,
    servingSize: 200,
    servingUnit: 'g',
    dietType: 'veg',
    isSeed: true,
    isHealthy: true,
    isSupplement: false,
    prepTime: '5 mins',
    ingredients: [
      '1/2 cup fresh paneer',
      '1/2 cup thick curd',
      '1/4 cup mixed berries',
      '1 tsp honey'
    ],
    instructions: [
      'Blend paneer, curd, and honey until smooth and thick.',
      'Pour into a bowl.',
      'Top with fresh berries, nuts, and serve.'
    ],
    servings: 1
  }
];

const seedFoods = async () => {
  try {
    console.log('Seeding/updating standard Indian food library with recipes...');
    for (const food of indianFoods) {
      await Food.findOneAndUpdate(
        { name: food.name },
        { $set: food },
        { upsert: true, new: true }
      );
    }
    console.log('Food library successfully seeded and updated with recipes!');
  } catch (error) {
    console.error('Error seeding food items:', error);
  }
};

module.exports = seedFoods;

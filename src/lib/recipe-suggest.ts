type SuggestedIngredient = {
  name: string;
  quantity: number;
  unit: string;
  category: string;
};

const RECIPE_DB: Record<string, SuggestedIngredient[]> = {
  "chicken biryani": [
    { name: "Chicken", quantity: 200, unit: "g", category: "Protein" },
    { name: "Basmati Rice", quantity: 150, unit: "g", category: "Grains" },
    { name: "Onions", quantity: 80, unit: "g", category: "Vegetables" },
    { name: "Tomatoes", quantity: 50, unit: "g", category: "Vegetables" },
    { name: "Spices", quantity: 15, unit: "g", category: "Spices" },
    { name: "Oil", quantity: 20, unit: "ml", category: "Oils" },
  ],
  "chicken tikka masala": [
    { name: "Chicken", quantity: 200, unit: "g", category: "Protein" },
    { name: "Tomatoes", quantity: 100, unit: "g", category: "Vegetables" },
    { name: "Cream", quantity: 50, unit: "ml", category: "Dairy" },
    { name: "Onions", quantity: 60, unit: "g", category: "Vegetables" },
    { name: "Spices", quantity: 15, unit: "g", category: "Spices" },
    { name: "Oil", quantity: 15, unit: "ml", category: "Oils" },
  ],
  "margherita pizza": [
    { name: "Pizza Dough", quantity: 250, unit: "g", category: "Grains" },
    { name: "Tomato Sauce", quantity: 80, unit: "g", category: "Sauces" },
    { name: "Mozzarella", quantity: 120, unit: "g", category: "Dairy" },
    { name: "Basil", quantity: 5, unit: "g", category: "Herbs" },
  ],
  "caesar salad": [
    { name: "Romaine Lettuce", quantity: 120, unit: "g", category: "Vegetables" },
    { name: "Parmesan", quantity: 20, unit: "g", category: "Dairy" },
    { name: "Croutons", quantity: 30, unit: "g", category: "Grains" },
    { name: "Chicken", quantity: 100, unit: "g", category: "Protein" },
    { name: "Caesar Dressing", quantity: 30, unit: "ml", category: "Sauces" },
  ],
  "tomato soup": [
    { name: "Tomatoes", quantity: 300, unit: "g", category: "Vegetables" },
    { name: "Onions", quantity: 50, unit: "g", category: "Vegetables" },
    { name: "Cream", quantity: 30, unit: "ml", category: "Dairy" },
    { name: "Garlic", quantity: 10, unit: "g", category: "Vegetables" },
    { name: "Oil", quantity: 15, unit: "ml", category: "Oils" },
  ],
  "pasta carbonara": [
    { name: "Pasta", quantity: 150, unit: "g", category: "Grains" },
    { name: "Bacon", quantity: 60, unit: "g", category: "Protein" },
    { name: "Eggs", quantity: 2, unit: "units", category: "Dairy" },
    { name: "Parmesan", quantity: 30, unit: "g", category: "Dairy" },
    { name: "Cream", quantity: 30, unit: "ml", category: "Dairy" },
  ],
  "fish and chips": [
    { name: "White Fish", quantity: 200, unit: "g", category: "Protein" },
    { name: "Potatoes", quantity: 250, unit: "g", category: "Vegetables" },
    { name: "Flour", quantity: 50, unit: "g", category: "Grains" },
    { name: "Oil", quantity: 100, unit: "ml", category: "Oils" },
  ],
  "beef burger": [
    { name: "Beef Mince", quantity: 180, unit: "g", category: "Protein" },
    { name: "Burger Bun", quantity: 1, unit: "units", category: "Grains" },
    { name: "Lettuce", quantity: 20, unit: "g", category: "Vegetables" },
    { name: "Tomatoes", quantity: 30, unit: "g", category: "Vegetables" },
    { name: "Onions", quantity: 20, unit: "g", category: "Vegetables" },
    { name: "Cheese", quantity: 25, unit: "g", category: "Dairy" },
  ],
  "grilled salmon": [
    { name: "Salmon", quantity: 200, unit: "g", category: "Protein" },
    { name: "Lemon", quantity: 1, unit: "units", category: "Fruits" },
    { name: "Asparagus", quantity: 80, unit: "g", category: "Vegetables" },
    { name: "Oil", quantity: 15, unit: "ml", category: "Oils" },
  ],
  "spinach curry": [
    { name: "Spinach", quantity: 200, unit: "g", category: "Vegetables" },
    { name: "Onions", quantity: 60, unit: "g", category: "Vegetables" },
    { name: "Tomatoes", quantity: 80, unit: "g", category: "Vegetables" },
    { name: "Spices", quantity: 15, unit: "g", category: "Spices" },
    { name: "Cream", quantity: 30, unit: "ml", category: "Dairy" },
    { name: "Oil", quantity: 15, unit: "ml", category: "Oils" },
  ],
  "chocolate cake": [
    { name: "Flour", quantity: 100, unit: "g", category: "Grains" },
    { name: "Cocoa Powder", quantity: 30, unit: "g", category: "Baking" },
    { name: "Sugar", quantity: 80, unit: "g", category: "Baking" },
    { name: "Butter", quantity: 60, unit: "g", category: "Dairy" },
    { name: "Eggs", quantity: 2, unit: "units", category: "Dairy" },
  ],
  "french fries": [
    { name: "Potatoes", quantity: 200, unit: "g", category: "Vegetables" },
    { name: "Oil", quantity: 80, unit: "ml", category: "Oils" },
  ],
  "garlic bread": [
    { name: "Bread", quantity: 100, unit: "g", category: "Grains" },
    { name: "Butter", quantity: 20, unit: "g", category: "Dairy" },
    { name: "Garlic", quantity: 10, unit: "g", category: "Vegetables" },
  ],
  "bruschetta": [
    { name: "Bread", quantity: 80, unit: "g", category: "Grains" },
    { name: "Tomatoes", quantity: 100, unit: "g", category: "Vegetables" },
    { name: "Basil", quantity: 5, unit: "g", category: "Herbs" },
    { name: "Oil", quantity: 15, unit: "ml", category: "Oils" },
  ],
  "chicken wings": [
    { name: "Chicken Wings", quantity: 300, unit: "g", category: "Protein" },
    { name: "Oil", quantity: 50, unit: "ml", category: "Oils" },
    { name: "Spices", quantity: 10, unit: "g", category: "Spices" },
  ],
  "steak": [
    { name: "Beef Steak", quantity: 250, unit: "g", category: "Protein" },
    { name: "Butter", quantity: 20, unit: "g", category: "Dairy" },
    { name: "Garlic", quantity: 5, unit: "g", category: "Vegetables" },
    { name: "Oil", quantity: 15, unit: "ml", category: "Oils" },
  ],
  "fried rice": [
    { name: "Basmati Rice", quantity: 200, unit: "g", category: "Grains" },
    { name: "Eggs", quantity: 2, unit: "units", category: "Dairy" },
    { name: "Onions", quantity: 40, unit: "g", category: "Vegetables" },
    { name: "Oil", quantity: 20, unit: "ml", category: "Oils" },
    { name: "Soy Sauce", quantity: 15, unit: "ml", category: "Sauces" },
  ],
  "ice cream": [
    { name: "Cream", quantity: 100, unit: "ml", category: "Dairy" },
    { name: "Sugar", quantity: 40, unit: "g", category: "Baking" },
    { name: "Milk", quantity: 80, unit: "ml", category: "Dairy" },
  ],
};

export function suggestRecipe(dishName: string): SuggestedIngredient[] {
  const key = dishName.toLowerCase().trim();
  if (RECIPE_DB[key]) return RECIPE_DB[key];
  for (const [k, v] of Object.entries(RECIPE_DB)) {
    if (key.includes(k) || k.includes(key)) return v;
  }
  for (const [k, v] of Object.entries(RECIPE_DB)) {
    const words = key.split(/\s+/);
    const kWords = k.split(/\s+/);
    if (words.some((w) => kWords.includes(w))) return v;
  }
  return [];
}

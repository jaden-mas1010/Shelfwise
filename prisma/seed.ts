import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 86400000);
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 86400000);
}

async function main() {
  await prisma.wasteRecord.deleteMany();
  await prisma.recipeIngredient.deleteMany();
  await prisma.deliveryItem.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.stockTakeItem.deleteMany();
  await prisma.stockTake.deleteMany();
  await prisma.inventoryBatch.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.ingredient.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.appSettings.deleteMany();

  console.log("Seeding ShelfWise demo data (India)...");

  // Settings
  await prisma.appSettings.create({
    data: { id: "singleton", restaurantName: "Spice Garden", cuisineType: "North Indian", weeklyWasteBudget: 5000 },
  });

  // Suppliers
  const suppliers = await Promise.all([
    prisma.supplier.create({ data: { name: "Sharma Fresh Vegetables", phone: "+91-98100-12345", email: "orders@sharmafresh.in" } }),
    prisma.supplier.create({ data: { name: "Gupta Wholesale", phone: "+91-98100-67890", email: "supply@guptawholesale.in" } }),
    prisma.supplier.create({ data: { name: "Malabar Seafood", phone: "+91-98100-11223", email: "fish@malabarseafood.in" } }),
    prisma.supplier.create({ data: { name: "Amul Dairy Distributor", phone: "+91-98100-44556", email: "orders@amuldistributor.in" } }),
  ]);

  // Ingredients
  const ingredients: Record<string, { id: string }> = {};
  const ingData = [
    { name: "Chicken", category: "Protein", unit: "kg", typicalShelfDays: 3 },
    { name: "Mutton", category: "Protein", unit: "kg", typicalShelfDays: 3 },
    { name: "Prawns", category: "Protein", unit: "kg", typicalShelfDays: 2 },
    { name: "Fish (Pomfret)", category: "Protein", unit: "kg", typicalShelfDays: 2 },
    { name: "Paneer", category: "Dairy", unit: "kg", typicalShelfDays: 5 },
    { name: "Eggs", category: "Dairy", unit: "units", typicalShelfDays: 14 },
    { name: "Curd (Dahi)", category: "Dairy", unit: "kg", typicalShelfDays: 5 },
    { name: "Cream", category: "Dairy", unit: "L", typicalShelfDays: 7 },
    { name: "Butter", category: "Dairy", unit: "kg", typicalShelfDays: 30 },
    { name: "Ghee", category: "Dairy", unit: "kg", typicalShelfDays: 90 },
    { name: "Milk", category: "Dairy", unit: "L", typicalShelfDays: 3 },
    { name: "Tomatoes", category: "Vegetables", unit: "kg", typicalShelfDays: 5 },
    { name: "Onions", category: "Vegetables", unit: "kg", typicalShelfDays: 21 },
    { name: "Potatoes", category: "Vegetables", unit: "kg", typicalShelfDays: 21 },
    { name: "Green Chillies", category: "Vegetables", unit: "kg", typicalShelfDays: 7 },
    { name: "Capsicum", category: "Vegetables", unit: "kg", typicalShelfDays: 5 },
    { name: "Palak (Spinach)", category: "Vegetables", unit: "kg", typicalShelfDays: 3 },
    { name: "Methi (Fenugreek)", category: "Vegetables", unit: "kg", typicalShelfDays: 3 },
    { name: "Cauliflower", category: "Vegetables", unit: "kg", typicalShelfDays: 5 },
    { name: "Peas", category: "Vegetables", unit: "kg", typicalShelfDays: 4 },
    { name: "Ginger", category: "Vegetables", unit: "kg", typicalShelfDays: 21 },
    { name: "Garlic", category: "Vegetables", unit: "kg", typicalShelfDays: 21 },
    { name: "Coriander Leaves", category: "Herbs", unit: "g", typicalShelfDays: 3 },
    { name: "Mint Leaves", category: "Herbs", unit: "g", typicalShelfDays: 3 },
    { name: "Curry Leaves", category: "Herbs", unit: "g", typicalShelfDays: 5 },
    { name: "Basmati Rice", category: "Grains", unit: "kg", typicalShelfDays: 180 },
    { name: "Atta (Wheat Flour)", category: "Grains", unit: "kg", typicalShelfDays: 60 },
    { name: "Maida", category: "Grains", unit: "kg", typicalShelfDays: 90 },
    { name: "Besan (Gram Flour)", category: "Grains", unit: "kg", typicalShelfDays: 90 },
    { name: "Toor Dal", category: "Lentils", unit: "kg", typicalShelfDays: 180 },
    { name: "Chana Dal", category: "Lentils", unit: "kg", typicalShelfDays: 180 },
    { name: "Moong Dal", category: "Lentils", unit: "kg", typicalShelfDays: 180 },
    { name: "Rajma (Kidney Beans)", category: "Lentils", unit: "kg", typicalShelfDays: 180 },
    { name: "Mustard Oil", category: "Oils", unit: "L", typicalShelfDays: 180 },
    { name: "Refined Oil", category: "Oils", unit: "L", typicalShelfDays: 180 },
    { name: "Turmeric Powder", category: "Spices", unit: "kg", typicalShelfDays: 365 },
    { name: "Red Chilli Powder", category: "Spices", unit: "kg", typicalShelfDays: 365 },
    { name: "Garam Masala", category: "Spices", unit: "kg", typicalShelfDays: 180 },
    { name: "Cumin (Jeera)", category: "Spices", unit: "kg", typicalShelfDays: 365 },
    { name: "Coriander Powder", category: "Spices", unit: "kg", typicalShelfDays: 365 },
    { name: "Lemon", category: "Fruits", unit: "units", typicalShelfDays: 10 },
    { name: "Sugar", category: "Baking", unit: "kg", typicalShelfDays: 365 },
    { name: "Naan Dough", category: "Grains", unit: "kg", typicalShelfDays: 2 },
  ];

  for (const d of ingData) {
    const ing = await prisma.ingredient.create({ data: d });
    ingredients[d.name] = ing;
  }

  // Inventory batches — mix of fresh, expiring, and expired
  const batches = [
    { name: "Tomatoes", qty: 8, days: 2, price: 160, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Tomatoes", qty: 5, days: 5, price: 100, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Onions", qty: 15, days: 15, price: 450, supplier: "Sharma Fresh Vegetables", location: "Dry Store" },
    { name: "Potatoes", qty: 20, days: 18, price: 400, supplier: "Sharma Fresh Vegetables", location: "Dry Store" },
    { name: "Green Chillies", qty: 2, days: 4, price: 100, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Capsicum", qty: 3, days: 3, price: 150, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Palak (Spinach)", qty: 3, days: 1, price: 90, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Methi (Fenugreek)", qty: 1, days: 1, price: 40, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Cauliflower", qty: 5, days: 3, price: 150, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Peas", qty: 3, days: 2, price: 180, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Ginger", qty: 2, days: 15, price: 160, supplier: "Sharma Fresh Vegetables", location: "Dry Store" },
    { name: "Garlic", qty: 2, days: 15, price: 200, supplier: "Sharma Fresh Vegetables", location: "Dry Store" },
    { name: "Coriander Leaves", qty: 200, days: 1, price: 40, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Mint Leaves", qty: 100, days: 1, price: 30, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Curry Leaves", qty: 50, days: 3, price: 20, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Chicken", qty: 10, days: 1, price: 2200, supplier: "Gupta Wholesale", location: "Walk-in Fridge" },
    { name: "Chicken", qty: 5, days: -1, price: 1100, supplier: "Gupta Wholesale", location: "Walk-in Fridge" },
    { name: "Mutton", qty: 5, days: 1, price: 3500, supplier: "Gupta Wholesale", location: "Walk-in Fridge" },
    { name: "Prawns", qty: 3, days: 0, price: 1800, supplier: "Malabar Seafood", location: "Walk-in Fridge" },
    { name: "Fish (Pomfret)", qty: 2, days: 0, price: 1200, supplier: "Malabar Seafood", location: "Walk-in Fridge" },
    { name: "Paneer", qty: 5, days: 3, price: 1500, supplier: "Amul Dairy Distributor", location: "Walk-in Fridge" },
    { name: "Paneer", qty: 3, days: -1, price: 900, supplier: "Amul Dairy Distributor", location: "Walk-in Fridge" },
    { name: "Eggs", qty: 60, days: 10, price: 420, supplier: "Gupta Wholesale", location: "Walk-in Fridge" },
    { name: "Curd (Dahi)", qty: 5, days: 3, price: 200, supplier: "Amul Dairy Distributor", location: "Walk-in Fridge" },
    { name: "Cream", qty: 2, days: 4, price: 300, supplier: "Amul Dairy Distributor", location: "Walk-in Fridge" },
    { name: "Butter", qty: 3, days: 20, price: 450, supplier: "Amul Dairy Distributor", location: "Walk-in Fridge" },
    { name: "Ghee", qty: 5, days: 60, price: 2500, supplier: "Amul Dairy Distributor", location: "Dry Store" },
    { name: "Milk", qty: 10, days: 1, price: 500, supplier: "Amul Dairy Distributor", location: "Walk-in Fridge" },
    { name: "Basmati Rice", qty: 25, days: 150, price: 2250, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Atta (Wheat Flour)", qty: 10, days: 40, price: 400, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Maida", qty: 5, days: 60, price: 200, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Besan (Gram Flour)", qty: 5, days: 60, price: 350, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Toor Dal", qty: 10, days: 150, price: 1300, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Chana Dal", qty: 5, days: 150, price: 500, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Moong Dal", qty: 5, days: 150, price: 600, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Rajma (Kidney Beans)", qty: 5, days: 150, price: 450, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Naan Dough", qty: 5, days: 1, price: 200, supplier: "Gupta Wholesale", location: "Kitchen Prep" },
    { name: "Mustard Oil", qty: 5, days: 120, price: 750, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Refined Oil", qty: 10, days: 120, price: 1200, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Turmeric Powder", qty: 2, days: 300, price: 240, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Red Chilli Powder", qty: 2, days: 300, price: 400, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Garam Masala", qty: 1, days: 120, price: 350, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Cumin (Jeera)", qty: 2, days: 300, price: 300, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Coriander Powder", qty: 2, days: 300, price: 200, supplier: "Gupta Wholesale", location: "Dry Store" },
    { name: "Lemon", qty: 30, days: 7, price: 150, supplier: "Sharma Fresh Vegetables", location: "Walk-in Fridge" },
    { name: "Sugar", qty: 10, days: 300, price: 400, supplier: "Gupta Wholesale", location: "Dry Store" },
  ];

  for (const b of batches) {
    const ing = ingredients[b.name];
    if (!ing) continue;
    await prisma.inventoryBatch.create({
      data: {
        ingredientId: ing.id,
        quantity: b.qty,
        initialQuantity: b.qty,
        unit: ingData.find((i) => i.name === b.name)?.unit || "kg",
        expiryDate: daysFromNow(b.days),
        purchaseDate: daysAgo(Math.max(0, (ingData.find((i) => i.name === b.name)?.typicalShelfDays || 7) - b.days)),
        purchasePrice: b.price,
        supplier: b.supplier,
        storageLocation: b.location,
        status: "active",
      },
    });
  }

  // Menu items with recipes — Indian dishes with INR prices
  const dishes = [
    {
      name: "Butter Chicken", category: "Mains", price: 320, description: "Creamy tomato-based chicken curry",
      recipe: [{ ing: "Chicken", qty: 0.2, unit: "kg" }, { ing: "Tomatoes", qty: 0.1, unit: "kg" }, { ing: "Cream", qty: 0.03, unit: "L" }, { ing: "Butter", qty: 0.02, unit: "kg" }, { ing: "Onions", qty: 0.05, unit: "kg" }, { ing: "Garam Masala", qty: 0.005, unit: "kg" }, { ing: "Red Chilli Powder", qty: 0.003, unit: "kg" }, { ing: "Coriander Leaves", qty: 5, unit: "g" }],
    },
    {
      name: "Chicken Biryani", category: "Mains", price: 350, description: "Fragrant basmati rice layered with spiced chicken",
      recipe: [{ ing: "Chicken", qty: 0.2, unit: "kg" }, { ing: "Basmati Rice", qty: 0.15, unit: "kg" }, { ing: "Onions", qty: 0.08, unit: "kg" }, { ing: "Curd (Dahi)", qty: 0.03, unit: "kg" }, { ing: "Garam Masala", qty: 0.005, unit: "kg" }, { ing: "Ghee", qty: 0.015, unit: "kg" }, { ing: "Mint Leaves", qty: 5, unit: "g" }, { ing: "Coriander Leaves", qty: 5, unit: "g" }],
    },
    {
      name: "Mutton Rogan Josh", category: "Mains", price: 450, description: "Kashmiri-style slow-cooked mutton",
      recipe: [{ ing: "Mutton", qty: 0.25, unit: "kg" }, { ing: "Onions", qty: 0.08, unit: "kg" }, { ing: "Tomatoes", qty: 0.05, unit: "kg" }, { ing: "Curd (Dahi)", qty: 0.03, unit: "kg" }, { ing: "Red Chilli Powder", qty: 0.005, unit: "kg" }, { ing: "Garam Masala", qty: 0.005, unit: "kg" }, { ing: "Mustard Oil", qty: 0.02, unit: "L" }],
    },
    {
      name: "Paneer Butter Masala", category: "Mains", price: 280, description: "Cottage cheese in rich tomato gravy",
      recipe: [{ ing: "Paneer", qty: 0.15, unit: "kg" }, { ing: "Tomatoes", qty: 0.1, unit: "kg" }, { ing: "Cream", qty: 0.03, unit: "L" }, { ing: "Butter", qty: 0.02, unit: "kg" }, { ing: "Onions", qty: 0.05, unit: "kg" }, { ing: "Garam Masala", qty: 0.005, unit: "kg" }, { ing: "Coriander Leaves", qty: 5, unit: "g" }],
    },
    {
      name: "Palak Paneer", category: "Mains", price: 260, description: "Spinach and cottage cheese curry",
      recipe: [{ ing: "Paneer", qty: 0.12, unit: "kg" }, { ing: "Palak (Spinach)", qty: 0.2, unit: "kg" }, { ing: "Onions", qty: 0.05, unit: "kg" }, { ing: "Green Chillies", qty: 0.01, unit: "kg" }, { ing: "Cream", qty: 0.02, unit: "L" }, { ing: "Cumin (Jeera)", qty: 0.003, unit: "kg" }],
    },
    {
      name: "Dal Makhani", category: "Mains", price: 240, description: "Slow-cooked black lentils with cream",
      recipe: [{ ing: "Toor Dal", qty: 0.1, unit: "kg" }, { ing: "Butter", qty: 0.02, unit: "kg" }, { ing: "Cream", qty: 0.03, unit: "L" }, { ing: "Tomatoes", qty: 0.05, unit: "kg" }, { ing: "Onions", qty: 0.03, unit: "kg" }, { ing: "Garam Masala", qty: 0.003, unit: "kg" }],
    },
    {
      name: "Rajma Chawal", category: "Mains", price: 220, description: "Kidney beans curry with steamed rice",
      recipe: [{ ing: "Rajma (Kidney Beans)", qty: 0.1, unit: "kg" }, { ing: "Basmati Rice", qty: 0.12, unit: "kg" }, { ing: "Tomatoes", qty: 0.08, unit: "kg" }, { ing: "Onions", qty: 0.05, unit: "kg" }, { ing: "Cumin (Jeera)", qty: 0.003, unit: "kg" }, { ing: "Refined Oil", qty: 0.015, unit: "L" }],
    },
    {
      name: "Chole Bhature", category: "Mains", price: 200, description: "Spiced chickpeas with fried bread",
      recipe: [{ ing: "Chana Dal", qty: 0.12, unit: "kg" }, { ing: "Maida", qty: 0.1, unit: "kg" }, { ing: "Onions", qty: 0.05, unit: "kg" }, { ing: "Tomatoes", qty: 0.05, unit: "kg" }, { ing: "Refined Oil", qty: 0.08, unit: "L" }, { ing: "Garam Masala", qty: 0.005, unit: "kg" }],
    },
    {
      name: "Tandoori Chicken", category: "Starters", price: 350, description: "Chargrilled chicken marinated in yogurt and spices",
      recipe: [{ ing: "Chicken", qty: 0.3, unit: "kg" }, { ing: "Curd (Dahi)", qty: 0.05, unit: "kg" }, { ing: "Red Chilli Powder", qty: 0.005, unit: "kg" }, { ing: "Lemon", qty: 1, unit: "units" }, { ing: "Ginger", qty: 0.01, unit: "kg" }, { ing: "Garlic", qty: 0.01, unit: "kg" }],
    },
    {
      name: "Paneer Tikka", category: "Starters", price: 280, description: "Grilled paneer with bell peppers and onions",
      recipe: [{ ing: "Paneer", qty: 0.15, unit: "kg" }, { ing: "Capsicum", qty: 0.05, unit: "kg" }, { ing: "Onions", qty: 0.05, unit: "kg" }, { ing: "Curd (Dahi)", qty: 0.03, unit: "kg" }, { ing: "Red Chilli Powder", qty: 0.003, unit: "kg" }],
    },
    {
      name: "Samosa (2 pcs)", category: "Starters", price: 120, description: "Crispy pastry filled with spiced potatoes and peas",
      recipe: [{ ing: "Potatoes", qty: 0.1, unit: "kg" }, { ing: "Peas", qty: 0.03, unit: "kg" }, { ing: "Maida", qty: 0.05, unit: "kg" }, { ing: "Cumin (Jeera)", qty: 0.003, unit: "kg" }, { ing: "Refined Oil", qty: 0.06, unit: "L" }, { ing: "Green Chillies", qty: 0.005, unit: "kg" }],
    },
    {
      name: "Pakora Platter", category: "Starters", price: 150, description: "Mixed vegetable fritters with chutney",
      recipe: [{ ing: "Besan (Gram Flour)", qty: 0.08, unit: "kg" }, { ing: "Onions", qty: 0.08, unit: "kg" }, { ing: "Palak (Spinach)", qty: 0.05, unit: "kg" }, { ing: "Green Chillies", qty: 0.005, unit: "kg" }, { ing: "Refined Oil", qty: 0.08, unit: "L" }],
    },
    {
      name: "Butter Naan", category: "Breads", price: 60, description: "Soft tandoor-baked bread with butter",
      recipe: [{ ing: "Naan Dough", qty: 0.08, unit: "kg" }, { ing: "Butter", qty: 0.01, unit: "kg" }],
    },
    {
      name: "Garlic Naan", category: "Breads", price: 70, description: "Naan topped with garlic and coriander",
      recipe: [{ ing: "Naan Dough", qty: 0.08, unit: "kg" }, { ing: "Butter", qty: 0.01, unit: "kg" }, { ing: "Garlic", qty: 0.005, unit: "kg" }, { ing: "Coriander Leaves", qty: 3, unit: "g" }],
    },
    {
      name: "Roti (2 pcs)", category: "Breads", price: 40, description: "Whole wheat flatbread",
      recipe: [{ ing: "Atta (Wheat Flour)", qty: 0.06, unit: "kg" }, { ing: "Ghee", qty: 0.005, unit: "kg" }],
    },
    {
      name: "Jeera Rice", category: "Sides", price: 140, description: "Cumin-tempered steamed rice",
      recipe: [{ ing: "Basmati Rice", qty: 0.12, unit: "kg" }, { ing: "Cumin (Jeera)", qty: 0.005, unit: "kg" }, { ing: "Ghee", qty: 0.01, unit: "kg" }],
    },
    {
      name: "Raita", category: "Sides", price: 80, description: "Yogurt with cucumber and spices",
      recipe: [{ ing: "Curd (Dahi)", qty: 0.1, unit: "kg" }, { ing: "Cumin (Jeera)", qty: 0.002, unit: "kg" }],
    },
    {
      name: "Gulab Jamun (2 pcs)", category: "Desserts", price: 100, description: "Deep-fried milk dumplings in sugar syrup",
      recipe: [{ ing: "Milk", qty: 0.1, unit: "L" }, { ing: "Maida", qty: 0.03, unit: "kg" }, { ing: "Sugar", qty: 0.05, unit: "kg" }, { ing: "Ghee", qty: 0.02, unit: "kg" }, { ing: "Refined Oil", qty: 0.03, unit: "L" }],
    },
  ];

  for (const dish of dishes) {
    const item = await prisma.menuItem.create({
      data: { name: dish.name, category: dish.category, price: dish.price, description: dish.description },
    });
    for (const r of dish.recipe) {
      const ing = ingredients[r.ing];
      if (!ing) continue;
      await prisma.recipeIngredient.create({
        data: { menuItemId: item.id, ingredientId: ing.id, quantity: r.qty, unit: r.unit },
      });
    }
  }

  // Waste records — spread over last 3 weeks (costs in INR)
  const wasteEntries = [
    { name: "Tomatoes", qty: 2.0, cat: "expired", cost: 40, daysAgo: 1 },
    { name: "Tomatoes", qty: 3.0, cat: "expired", cost: 60, daysAgo: 5 },
    { name: "Tomatoes", qty: 1.5, cat: "spoiled", cost: 30, daysAgo: 10 },
    { name: "Palak (Spinach)", qty: 1.0, cat: "expired", cost: 30, daysAgo: 2 },
    { name: "Palak (Spinach)", qty: 1.5, cat: "expired", cost: 45, daysAgo: 8 },
    { name: "Palak (Spinach)", qty: 0.8, cat: "spoiled", cost: 24, daysAgo: 14 },
    { name: "Chicken", qty: 1.0, cat: "expired", cost: 220, daysAgo: 3 },
    { name: "Chicken", qty: 0.5, cat: "over_prepped", cost: 110, daysAgo: 7 },
    { name: "Paneer", qty: 0.5, cat: "expired", cost: 150, daysAgo: 4 },
    { name: "Paneer", qty: 0.3, cat: "spoiled", cost: 90, daysAgo: 12 },
    { name: "Cream", qty: 0.5, cat: "expired", cost: 75, daysAgo: 6 },
    { name: "Naan Dough", qty: 1.5, cat: "expired", cost: 60, daysAgo: 2 },
    { name: "Naan Dough", qty: 2.0, cat: "expired", cost: 80, daysAgo: 9 },
    { name: "Coriander Leaves", qty: 50, cat: "spoiled", cost: 10, daysAgo: 3 },
    { name: "Mint Leaves", qty: 30, cat: "spoiled", cost: 9, daysAgo: 5 },
    { name: "Milk", qty: 2.0, cat: "expired", cost: 100, daysAgo: 2 },
    { name: "Curd (Dahi)", qty: 1.0, cat: "expired", cost: 40, daysAgo: 6 },
    { name: "Mutton", qty: 0.5, cat: "over_prepped", cost: 350, daysAgo: 4 },
    { name: "Prawns", qty: 0.5, cat: "expired", cost: 300, daysAgo: 1 },
    { name: "Methi (Fenugreek)", qty: 0.5, cat: "expired", cost: 20, daysAgo: 7 },
    { name: "Fish (Pomfret)", qty: 0.3, cat: "expired", cost: 180, daysAgo: 3 },
  ];

  for (const w of wasteEntries) {
    const ing = ingredients[w.name];
    if (!ing) continue;
    await prisma.wasteRecord.create({
      data: {
        ingredientId: ing.id,
        quantity: w.qty,
        unit: ingData.find((i) => i.name === w.name)?.unit || "kg",
        category: w.cat,
        costEstimate: w.cost,
        recordedAt: daysAgo(w.daysAgo),
      },
    });
  }

  console.log("Done! Seeded: 43 ingredients, 46 batches, 18 dishes, 4 suppliers, 21 waste records.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

// data.js: edit product names, descriptions and prices here
const CURRENCY = "$";

// "photo" is a real picture (a web address, or your own file such as "images/products/classic.jpg")
// Free photos from unsplash.com (Unsplash License)
const unsplash = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&h=600&q=75`;
// "model" is [type, config]: it draws the 3D version of the item
const burger = (bread, items) => ["burger", { bread, items }];
const pizza = (sauce, cheese, items) => ["pizza", { size: "medium", crust: "classic", sauce, cheese, items }];
const side = (type, variant) => [type, { variant }];

const PRODUCTS = [
  { id: "classic-burger", name: "Classic Burger", category: "burgers", price: 5.99,
    photo: unsplash("1586190848861-99aa4a171e90"),
    description: "Beef patty, cheddar, lettuce and tomato.",
    model: burger("sesame", { beef: 1, cheddar: 1, lettuce: 1, tomato: 1 }) },
  { id: "smoky-bbq", name: "Smoky BBQ Burger", category: "burgers", price: 7.99,
    photo: unsplash("1553979459-d2229ba7433b"),
    description: "Double beef, bacon, onion rings and BBQ sauce.",
    model: burger("brioche", { "double-beef": 1, cheddar: 1, bacon: 1, "onion-rings": 1, bbq: 1 }) },
  { id: "crispy-chicken", name: "Crispy Chicken Burger", category: "burgers", price: 6.49,
    photo: unsplash("1705131186176-1c7cdb830815"),
    description: "Crunchy chicken, lettuce, pickles and mayo.",
    model: burger("potato", { "crispy-chicken": 1, american: 1, lettuce: 1, pickles: 1, mayo: 1 }) },
  { id: "margherita", name: "Margherita Pizza", category: "pizzas", price: 8.99,
    photo: unsplash("1774806189017-f4c1f2760ad2"),
    description: "Tomato sauce, mozzarella and fresh basil.",
    model: ["pizza", { size: "medium", crust: "classic", sauce: "tomato", cheese: "mozzarella", items: {}, basil: true }] },
  { id: "pepperoni", name: "Pepperoni Pizza", category: "pizzas", price: 10.49,
    photo: unsplash("1534308983496-4fabb1a015ee"),
    description: "Loaded with pepperoni and mozzarella.",
    model: pizza("tomato", "mozzarella", { pepperoni: 2 }) },
  { id: "garden", name: "Garden Pizza", category: "pizzas", price: 9.49,
    photo: unsplash("1617470703128-26a0fc9af10f"),
    description: "Mushrooms, peppers, olives and onions.",
    model: pizza("tomato", "mozzarella", { mushrooms: 1, peppers: 1, olives: 1, onions: 1 }) },
  { id: "fries", name: "French Fries", category: "sides", price: 2.99,
    photo: unsplash("1634674599370-bec0babedb8a"),
    description: "Golden, crispy and lightly salted.", model: side("fries", "classic") },
  { id: "cheese-fries", name: "Cheese Fries", category: "sides", price: 3.99,
    photo: unsplash("1700835880456-2e5519fa54d6"),
    description: "Fries topped with warm cheddar sauce.", model: side("fries", "cheese") },
  { id: "soft-drink", name: "Soft Drink", category: "drinks", price: 1.99,
    photo: unsplash("1773188243488-702914547143"),
    description: "Ice-cold and refreshing.", model: side("drink", "cola") },
  { id: "orange-juice", name: "Orange Juice", category: "drinks", price: 2.49,
    photo: unsplash("1600271886742-f049cd451bba"),
    description: "Fresh and full of sunshine.", model: side("drink", "orange") },
  { id: "chocolate-cake", name: "Chocolate Cake", category: "desserts", price: 3.49,
    photo: unsplash("1505253599537-305b179737ce"),
    description: "A rich slice with chocolate frosting.", model: side("dessert", "cake") },
  { id: "ice-cream", name: "Ice Cream", category: "desserts", price: 2.99,
    photo: unsplash("1724805053558-aea1220afbfa"),
    description: "Vanilla, strawberry and chocolate scoops.", model: side("dessert", "icecream") }
];

// Special offers: change the prices here
const OFFERS = [
  { id: "solo-meal", name: "Solo Meal", price: 8.99, oldPrice: 10.97,
    description: "Classic Burger, French Fries and a Soft Drink.", model: PRODUCTS[0].model, photo: PRODUCTS[0].photo },
  { id: "pizza-night", name: "Pizza Night", price: 18.99, oldPrice: 22.96,
    description: "2 Margherita Pizzas and 2 Soft Drinks.", model: PRODUCTS[3].model, photo: PRODUCTS[3].photo },
  { id: "sweet-end", name: "Sweet Ending", price: 5.49, oldPrice: 6.48,
    description: "Chocolate Cake and Ice Cream.", model: PRODUCTS[10].model, photo: PRODUCTS[10].photo }
];

const CATEGORIES = [
  ["burgers", "Burgers"], ["pizzas", "Pizzas"], ["sides", "Sides"], ["drinks", "Drinks"], ["desserts", "Desserts"]
];
const DELIVERY_FEE = 2.0;

// ---------- Studio ingredients ----------
// "single" groups: pick one option. "multi" groups: add several, with a quantity up to "max".
// Each option is [id, name, price, max].
function group(id, title, mode, list) {
  return { id, title, mode, options: list.map(([oid, name, price, max = 3]) => ({ id: oid, name, price, max })) };
}

const STUDIOS = {
  burger: {
    label: "Burger", basePrice: 3.0, page: "burger-studio.html",
    groups: [
      group("bread", "Bread", "single", [
        ["classic", "Classic Bun", 0.8], ["sesame", "Sesame Bun", 0.9],
        ["brioche", "Brioche Bun", 1.2], ["potato", "Potato Bun", 1.1]]),
      group("main", "Main", "multi", [
        ["beef", "Beef Patty", 2.0], ["double-beef", "Double Beef Patty", 3.5, 1],
        ["crispy-chicken", "Crispy Chicken", 2.2, 2], ["grilled-chicken", "Grilled Chicken", 2.2, 2],
        ["cheese-patty", "Cheese Patty", 1.8, 2]]),
      group("cheese", "Cheese", "multi", [
        ["cheddar", "Cheddar", 0.6], ["american", "American Cheese", 0.6],
        ["swiss", "Swiss Cheese", 0.8], ["mozzarella", "Mozzarella", 0.8]]),
      group("veg", "Vegetables", "multi", [
        ["lettuce", "Lettuce", 0.3, 2], ["tomato", "Tomato", 0.4], ["onion", "Onion", 0.3],
        ["pickles", "Pickles", 0.3], ["jalapenos", "Jalapeños", 0.4]]),
      group("sauce", "Sauces", "multi", [
        ["ketchup", "Ketchup", 0.2, 1], ["mayo", "Mayonnaise", 0.2, 1], ["bbq", "BBQ Sauce", 0.3, 1],
        ["mustard", "Mustard", 0.2, 1], ["special", "Special Sauce", 0.4, 1]]),
      group("extras", "Extras", "multi", [
        ["bacon", "Bacon", 1.2], ["extra-cheese", "Extra Cheese", 0.7], ["extra-patty", "Extra Patty", 2.0, 2],
        ["onion-rings", "Onion Rings", 0.9, 2], ["crispy-onions", "Crispy Onions", 0.6, 2]])
    ],
    defaults: { bread: "sesame", items: { beef: 1, cheddar: 1, lettuce: 1, tomato: 1, special: 1 } }
  },
  pizza: {
    label: "Pizza", basePrice: 6.0, page: "pizza-studio.html",
    groups: [
      group("size", "Size", "single", [["small", "Small (9\")", -1.5], ["medium", "Medium (12\")", 0], ["large", "Large (15\")", 3.0]]),
      group("crust", "Base", "single", [["classic", "Classic Crust", 0], ["thin", "Thin Crust", 0],
        ["thick", "Thick Crust", 0.8], ["stuffed", "Stuffed Crust", 2.0]]),
      group("sauce", "Sauce", "single", [["tomato", "Tomato Sauce", 0], ["bbq", "BBQ Sauce", 0.5],
        ["alfredo", "Alfredo Sauce", 0.7], ["spicy", "Spicy Sauce", 0.5]]),
      group("cheese", "Cheese", "single", [["mozzarella", "Mozzarella", 1.0], ["cheddar", "Cheddar", 1.2],
        ["four", "Four Cheese", 2.2]]),
      group("meat", "Meat", "multi", [["pepperoni", "Pepperoni", 1.5, 2], ["beef", "Beef", 1.6, 2],
        ["chicken", "Chicken", 1.5, 2], ["sausage", "Sausage", 1.5, 2], ["turkey", "Smoked Turkey", 1.7, 2]]),
      group("veg", "Vegetables", "multi", [["mushrooms", "Mushrooms", 0.8, 2], ["peppers", "Green Peppers", 0.7, 2],
        ["olives", "Black Olives", 0.7, 2], ["onions", "Onions", 0.5, 2], ["tomatoes", "Tomatoes", 0.6, 2],
        ["jalapenos", "Jalapeños", 0.6, 2], ["corn", "Corn", 0.5, 2]]),
      group("extras", "Extras", "multi", [["extra-cheese", "Extra Cheese", 1.2, 1],
        ["extra-sauce", "Extra Sauce", 0.5, 1], ["extra-toppings", "Extra Toppings", 2.0, 1]])
    ],
    defaults: { size: "medium", crust: "classic", sauce: "tomato", cheese: "mozzarella", items: { pepperoni: 1, mushrooms: 1, olives: 1 } }
  }
};

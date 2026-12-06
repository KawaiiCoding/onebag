// Starting kit for the one-bag challenge (starts 1 January 2027, runs as long as you keep going). Litres are rough estimates; edit an item in the app to correct them.
// img: a product photo shipped in img/. A photo you take in the app replaces it.
// ownPhoto: the shipped picture is a photo of my actual item, shown as it is instead of on the grey product tile.
// consumable: something that gets used up and bought again (toothpaste, tissues). It has a place like anything else,
// but it is restocked instead of replaced and is not counted as a possession.
// zones: where an item is allowed to be. Shoes and the heavy jacket never go in or on the bag.
(function (g) {
  const ALL = ["worn", "packed", "strapped", "base"];
  const NO_BAG = ["worn", "base"];
  const BASE_ONLY = ["base"];
  // The first argument is a permanent id. Never reuse or renumber one: saved kits on people's devices are matched to this
  // list by id, so that changes made here (a new picture, a new item) reach them without touching their log.
  const it = (id, slot, name, icon, zone, litres, extra = {}) => ({ id, slot, name, icon, zone, litres, owned: true, zones: ALL, ...extra });

  g.OB_SEED = [
    it("backpack-1", "Backpack", "Aer Slim Pack 8.5 L", "🎒", "worn", 0, { zones: ["worn"], img: "img/aer.jpg" }),

    it("t-shirts-1", "T-shirts", "Merino T-shirt 1", "👕", "worn", 0.4, { img: "img/tshirt.jpg" }),
    it("t-shirts-2", "T-shirts", "Merino T-shirt 2", "👕", "packed", 0.4, { img: "img/tshirt.jpg" }),
    it("t-shirts-3", "T-shirts", "Merino T-shirt 3", "👕", "packed", 0.4, { img: "img/tshirt.jpg" }),
    it("t-shirts-4", "T-shirts", "Merino T-shirt 4 (spare)", "👕", "base", 0.4, { img: "img/tshirt.jpg" }),
    it("t-shirts-5", "T-shirts", "Merino T-shirt 5 (spare)", "👕", "base", 0.4, { img: "img/tshirt.jpg" }),
    it("t-shirts-6", "T-shirts", "Merino T-shirt 6 (spare)", "👕", "base", 0.4, { img: "img/tshirt.jpg" }),
    it("underwear-1", "Underwear", "Forvevo wool boxers 1", "🩲", "worn", 0.1, { img: "img/boxers.jpg" }),
    it("underwear-2", "Underwear", "Forvevo wool boxers 2", "🩲", "packed", 0.1, { img: "img/boxers.jpg" }),
    it("underwear-3", "Underwear", "Forvevo wool boxers 3", "🩲", "packed", 0.1, { img: "img/boxers.jpg" }),
    it("underwear-4", "Underwear", "Forvevo wool boxers 4 (spare)", "🩲", "base", 0.1, { img: "img/boxers.jpg" }),
    it("underwear-5", "Underwear", "Forvevo wool boxers 5 (spare)", "🩲", "base", 0.1, { img: "img/boxers.jpg" }),
    it("underwear-6", "Underwear", "Forvevo wool boxers 6 (spare)", "🩲", "base", 0.1, { img: "img/boxers.jpg" }),
    it("socks-1", "Socks", "Darn Tough Hiker Quarter socks 1", "🧦", "worn", 0.1, { img: "img/darntough.jpg" }),
    it("socks-2", "Socks", "Darn Tough Hiker Quarter socks 2", "🧦", "packed", 0.1, { img: "img/darntough.jpg" }),
    it("socks-3", "Socks", "Darn Tough Hiker Quarter socks 3", "🧦", "packed", 0.1, { img: "img/darntough.jpg" }),
    it("socks-4", "Socks", "Darn Tough Hiker Quarter socks 4 (spare)", "🧦", "base", 0.1, { img: "img/darntough.jpg" }),
    it("socks-5", "Socks", "Darn Tough Hiker Quarter socks 5 (spare)", "🧦", "base", 0.1, { img: "img/darntough.jpg" }),
    it("socks-6", "Socks", "Darn Tough Hiker Quarter socks 6 (spare)", "🧦", "base", 0.1, { img: "img/darntough.jpg" }),
    it("trousers-1", "Trousers", "Levi's 501 jeans, light blue", "👖", "worn", 0.9, { img: "img/jeans.jpg", ownPhoto: true }),
    it("belt-1", "Belt", "Black leather belt", "🪢", "worn", 0.1, { img: "img/belt.jpg" }),
    it("hoodie-1", "Hoodie", "Hoodie, beige", "🧥", "base", 3, { img: "img/hoodie.jpg" }),
    it("shirt-1", "Shirt", "Flannel shirt, red check", "👔", "packed", 0.6, { img: "img/flannel.jpg", ownPhoto: true }),
    it("shirt-2", "Shirt", "Amazon Essentials Oxford shirt, blue", "👔", "packed", 0.4, { img: "img/shirt.jpg" }),
    it("shorts-1", "Shorts", "Decathlon Run 100 shorts", "🩳", "packed", 0.3, { img: "img/shorts.jpg" }),
    it("base-layer-1", "Base layer", "Wool long-sleeve base layer", "🥋", "packed", 0.4, { img: "img/baselayer.jpg" }),
    it("leggings-1", "Leggings", "Uniqlo Heattech leggings (spare)", "🦵", "base", 0.3, { img: "img/uniqlo-leggings.jpg" }),
    it("leggings-2", "Leggings", "Thermal leggings", "🦵", "packed", 0.3, { img: "img/baselayer.jpg" }),
    it("beanie-1", "Beanie", "The North Face beanie, grey", "🧢", "packed", 0.15, { img: "img/beanie.jpg" }),
    it("gloves-1", "Gloves", "Mammut gloves", "🧤", "packed", 0.15, { img: "img/gloves.jpg" }),
    it("buff-1", "Buff", "Buff merino 1", "🧣", "packed", 0.1, { img: "img/buff.jpg" }),
    it("buff-2", "Buff", "Buff merino 2 (spare)", "🧣", "base", 0.1, { img: "img/buff.jpg" }),

    it("shoes-1", "Shoes", "Altra shoes, grey (good-looking)", "👞", "worn", 4, { zones: NO_BAG, img: "img/shoes-good.jpg" }),
    it("shoes-2", "Shoes", "Altra trail shoes, coral (training)", "👟", "base", 3, { zones: NO_BAG, img: "img/shoes-training.jpg" }),
    it("shoes-3", "Shoes", "Rieker lined boots (cold)", "🥾", "base", 5, { zones: NO_BAG, img: "img/shoes-cold.jpg" }),

    it("jackets-1", "Jackets", "Columbia winter jacket", "🧥", "worn", 6, { zones: NO_BAG, img: "img/jacket-winter.jpg" }),
    it("jackets-2", "Jackets", "Montbell down jacket", "🧥", "base", 1.0, { img: "img/jacket-down.jpg" }),
    it("jackets-3", "Jackets", "Mac in a Sac rain jacket", "🧥", "base", 0.7, { img: "img/jacket-rain.jpg" }),

    it("laptop-1", "Laptop", "MacBook Pro", "💻", "packed", 1.3, { img: "img/macbook.jpg" }),
    it("phone-1", "Phone", "iPhone 13 mini, black", "📱", "worn", 0, { img: "img/iphone.jpg" }),
    it("earbuds-1", "Earbuds", "AirPods 4", "🎧", "worn", 0, { img: "img/airpods.jpg" }),
    it("watch-1", "Watch", "Watch with Fitbit tracker on one strap", "⌚", "worn", 0, { img: "img/watch.jpg", ownPhoto: true }),
    it("watch-2", "Watch", "Suunto Clipper compass", "🧭", "packed", 0.01, { img: "img/compass.jpg" }),
    it("charger-1", "Charger", "UGREEN Nexode Air 65 W charger", "🔌", "packed", 0.15, { img: "img/ugreen.jpg" }),
    it("cable-1", "Cable", "Apple USB-C cable 2 m", "➰", "packed", 0.1, { img: "img/cable.jpg" }),
    it("cable-2", "Cable", "USB-C to Lightning adapter", "🔗", "packed", 0.01, { img: "img/adapter.jpg" }),
    it("power-bank-1", "Power bank", "NeoSeek M320 Air 20,000 mAh", "🔋", "packed", 0.35, { img: "img/powerbank.jpg" }),
    it("torch-1", "Torch", "Jeebel mini torch", "🔦", "packed", 0.03, { img: "img/torch.jpg", ownPhoto: true }),

    it("toiletries-1", "Toiletries", "Toothbrush", "🪥", "packed", 0.03, { img: "img/toothbrush.jpg" }),
    it("toiletries-2", "Toiletries", "Natch toothpaste tabs", "🧴", "packed", 0.1, { img: "img/toothpaste.jpg", consumable: true }),
    it("toiletries-3", "Toiletries", "Floss", "🧵", "packed", 0.02, { img: "img/floss.jpg", consumable: true }),
    it("toiletries-4", "Toiletries", "Wilkinson Intuition razor with trimmer", "🪒", "packed", 0.08, { owned: false, img: "img/razor.jpg" }),
    it("toiletries-5", "Toiletries", "Nail clippers (Japan)", "💅", "packed", 0.02, { img: "img/clippers.jpg" }),
    it("toiletries-6", "Toiletries", "KAI small scissors (Japan)", "✂️", "packed", 0.02, { img: "img/scissors.jpg" }),

    it("first-aid-1", "First aid", "First aid tin: plasters, ibuprofen, antiseptic", "🩹", "packed", 0.1, { consumable: true }),

    it("tissues-1", "Consumables", "Tempo tissues", "🧻", "packed", 0.05, { consumable: true }),
    it("soap-1", "Consumables", "Soap", "🧼", "base", 0.1, { consumable: true }),
    it("shampoo-1", "Consumables", "Shampoo", "🧴", "base", 0.3, { consumable: true }),
    it("deodorant-1", "Consumables", "Deodorant", "🧴", "base", 0.1, { consumable: true }),
    it("sunscreen-1", "Consumables", "Sunscreen", "🧴", "base", 0.1, { consumable: true }),
    it("laundry-1", "Consumables", "Laundry soap", "🧼", "base", 0.2, { consumable: true }),
    it("dishtabs-1", "Consumables", "Dishwasher tabs", "🫧", "base", 0.3, { consumable: true, zones: BASE_ONLY }),

    it("wallet-1", "Wallet", "Slim wallet with cards, ID and first aid", "👛", "worn", 0, { img: "img/wallet.jpg", ownPhoto: true }),
    it("documents-1", "Documents", "German passport", "🛂", "worn", 0, { img: "img/passport.jpg", ownPhoto: true }),
    it("documents-2", "Documents", "Backup debit card", "💳", "packed", 0),
    it("documents-3", "Documents", "Emergency cash", "💶", "packed", 0),
    it("documents-4", "Documents", "Paper note with emergency details", "📝", "packed", 0),

    it("cup-1", "Cup", "Mug", "☕", "base", 0.5, { zones: BASE_ONLY, img: "img/mug.jpg" }),
    it("towels-1", "Towels", "Turkish towel, grey", "🛁", "base", 2, { zones: BASE_ONLY, img: "img/towel-grey.jpg" }),
    it("towels-2", "Towels", "Turkish towel, blue", "🛁", "base", 2, { zones: BASE_ONLY, img: "img/towel-blue.jpg" }),
    it("cookware-1", "Cookware", "Stainless steel frying pan", "🍳", "base", 3, { owned: false, zones: BASE_ONLY, img: "img/pan.jpg" }),
    it("cookware-2", "Cookware", "Pot with lid 2 L", "🍲", "base", 3, { owned: false, zones: BASE_ONLY, img: "img/pot.jpg" }),
  ];
})(typeof globalThis !== "undefined" ? globalThis : window);

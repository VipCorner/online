/* ==========================================================================
   VIP CORNER — products.js
   Single source of truth for product data used by every page.
   Prices are demonstration values for this client showcase prototype.
   ========================================================================== */

const VIP_PRODUCTS = [
  /* ---- Three Piece ---- */
  {
    id: 'tp-bani',
    name: 'Bani Blush & Mint Set',
    category: 'Three Piece',
    price: 3450,
    image: 'assets/images/tp-bani.webp',
    alt: 'Blush pink and mint green embroidered three piece set',
    isNew: true
  },
  {
    id: 'tp-jasmin',
    name: 'Jasmin Olive Floral Set',
    category: 'Three Piece',
    price: 3850,
    image: 'assets/images/tp-jasmin.webp',
    alt: 'Olive green floral printed three piece with dupatta',
    isNew: true
  },
  {
    id: 'tp-teaparty',
    name: 'Tea Party Emerald Set',
    category: 'Three Piece',
    price: 3250,
    image: 'assets/images/tp-teaparty.webp',
    alt: 'Emerald green and pink three piece salwar kameez set',
    isNew: true
  },
  {
    id: 'tp-veneshiaa',
    name: 'Veneshiaa Ivory Set',
    category: 'Three Piece',
    price: 3650,
    image: 'assets/images/tp-veneshiaa.webp',
    alt: 'Ivory and beige elegant three piece set',
    isNew: false
  },
  {
    id: 'tp-fenna',
    name: 'Fenna Champagne Set',
    category: 'Three Piece',
    price: 4150,
    image: 'assets/images/tp-fenna.webp',
    alt: 'Champagne gold embroidered festive three piece set',
    isNew: false
  },
  {
    id: 'tp-peach',
    name: 'Peach Blossom Lawn Set',
    category: 'Three Piece',
    price: 3950,
    image: 'assets/images/tp-peach.webp',
    alt: 'Peach and yellow flowy lawn three piece set',
    isNew: true
  },
  {
    id: 'tp-ember',
    name: 'Ember Dusk Set',
    category: 'Three Piece',
    price: 4250,
    image: 'assets/images/tp-ember.webp',
    alt: 'Black kurti with warm orange dupatta three piece set',
    isNew: false
  },
  {
    id: 'tp-palazzo',
    name: 'Meadow Palazzo Set',
    category: 'Three Piece',
    price: 3750,
    image: 'assets/images/tp-green-palazzo.webp',
    alt: 'Sage green embroidered palazzo three piece set',
    isNew: false
  },

  /* ---- Kurtis ---- */
  {
    id: 'k-magenta',
    name: 'Magenta Festive Kurti',
    category: 'Kurtis',
    price: 1890,
    image: 'assets/images/k-magenta.webp',
    alt: 'Magenta embroidered festive kurti',
    isNew: true
  },
  {
    id: 'k-turquoise',
    name: 'Turquoise Breeze Kurti',
    category: 'Kurtis',
    price: 1650,
    image: 'assets/images/k-turquoise.webp',
    alt: 'Turquoise printed casual cotton kurti',
    isNew: true
  },
  {
    id: 'k-stairs',
    name: 'Rosewood Silk Kurti',
    category: 'Kurtis',
    price: 1950,
    image: 'assets/images/k-stairs.webp',
    alt: 'Rosewood pink silk kurti',
    isNew: true
  },
  {
    id: 'k-sunveil',
    name: 'Sunveil Amber Kurti',
    category: 'Kurtis',
    price: 1750,
    image: 'assets/images/k-yellow.webp',
    alt: 'Soft yellow kurti with matching dupatta',
    isNew: false
  },

  /* ---- Sarees ---- */
  {
    id: 's-olive',
    name: 'Olive Sheer Saree',
    category: 'Sarees',
    price: 4450,
    image: 'assets/images/s-olive.webp',
    alt: 'Olive toned sheer saree draped elegantly',
    isNew: false
  },
  {
    id: 's-aziza',
    name: 'Aziza Noir Saree',
    category: 'Sarees',
    price: 4750,
    image: 'assets/images/s-aziza.webp',
    alt: 'Deep black evening saree with embroidered border',
    isNew: false
  },
  {
    id: 's-sequin',
    name: 'Pearl Sequin Saree',
    category: 'Sarees',
    price: 4950,
    image: 'assets/images/s-sequin.webp',
    alt: 'Cream sequin worked festive saree',
    isNew: false
  },

  /* ---- Unstitched ---- */
  {
    id: 'u-navy',
    name: 'Nebula Navy Unstitched',
    category: 'Unstitched',
    price: 2850,
    image: 'assets/images/u-navy.webp',
    alt: 'Navy blue embroidered unstitched fabric with details',
    isNew: true
  },
  {
    id: 'u-crimson',
    name: 'Crimson Heirloom Set',
    category: 'Unstitched',
    price: 3150,
    image: 'assets/images/u-red.webp',
    alt: 'Crimson and maroon embroidered unstitched suit fabrics',
    isNew: false
  },
  {
    id: 'u-sky',
    name: 'Sky Loom Unstitched',
    category: 'Unstitched',
    price: 2950,
    image: 'assets/images/u-sky.webp',
    alt: 'Sky blue embroidered unstitched three piece fabric',
    isNew: false
  },
  {
    id: 'u-tealprint',
    name: 'Teal Garden Print',
    category: 'Unstitched',
    price: 2650,
    image: 'assets/images/u-teal-print.webp',
    alt: 'Teal floral printed unstitched fabric',
    isNew: true
  }
];

/* Category list derived from the data, in display order. */
const VIP_CATEGORIES = ['All', 'Three Piece', 'Kurtis', 'Sarees', 'Unstitched'];

/* Format a price in Bangladeshi Taka, e.g. "Tk 3,450". */
function vipFormatPrice(amount) {
  return 'Tk ' + amount.toLocaleString('en-IN');
}

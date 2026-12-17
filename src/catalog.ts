// Katalog awal Sal Pretty Things. Harga dalam Rupiah (IDR).
// `image` adalah slug aset yang dipetakan klien ke foto yang dibundel.
export interface Product {
  id: string;
  name: string;
  category: "tops" | "bottoms" | "accessories" | "footwear";
  subcategory: string;
  price: number;
  compareAt: number | null;
  rating: number;
  reviews: number;
  colors: { name: string; hex: string }[];
  sizes: string[];
  isNew: boolean;
  isBestSeller: boolean;
  description: string;
  details: string[];
  image: string;
}

const APPAREL_SIZES = ["S", "M", "L", "XL"];
const SHOE_SIZES = ["36", "37", "38", "39", "40"];
const ONE_SIZE = ["Satu Ukuran"];

export const PRODUCTS: Product[] = [
  {
    id: "blush-puff-blouse",
    name: "Blus Lengan Balon Blush",
    category: "tops",
    subcategory: "Blus",
    price: 189000,
    compareAt: 249000,
    rating: 4.9,
    reviews: 412,
    colors: [
      { name: "Pink Blush", hex: "#F7C8D8" },
      { name: "Biru Muda", hex: "#A8D8F0" },
      { name: "Krem", hex: "#FFF3D6" },
    ],
    sizes: APPAREL_SIZES,
    isNew: false,
    isBestSeller: true,
    description:
      "Blus berkerah sweetheart dengan lengan balon, detail pita kerut di depan, dan ujung ruffle yang lembut. Cantik dipadukan dengan jeans, rok, dan hari-hari cerahmu.",
    details: ["Bahan rayon blend yang adem", "Lengan balon dengan karet elastis", "Detail pita di bagian depan", "Cuci mesin air dingin, mode lembut"],
    image: "tops-1",
  },
  {
    id: "baby-blue-cloud-hoodie",
    name: "Hoodie Awan Biru Muda",
    category: "tops",
    subcategory: "Hoodie",
    price: 259000,
    compareAt: null,
    rating: 4.8,
    reviews: 356,
    colors: [
      { name: "Biru Muda", hex: "#A8D8F0" },
      { name: "Krem Mentega", hex: "#FFF0B8" },
      { name: "Pink Blush", hex: "#F7C8D8" },
    ],
    sizes: APPAREL_SIZES,
    isNew: false,
    isBestSeller: true,
    description:
      "Hoodie oversize selembut awan dalam warna biru muda khas kami, lengkap dengan kantong kanguru yang lega. Pelukan harian barumu untuk kuliah, kafe, dan malam yang santai.",
    details: ["Bagian dalam fleece lembut", "Potongan oversize yang santai", "Kantong kanguru", "Manset dan ujung ribbed"],
    image: "tops-2",
  },
  {
    id: "peach-soda-tee",
    name: "Kaos Grafis Soda Persik",
    category: "tops",
    subcategory: "Kaos",
    price: 129000,
    compareAt: null,
    rating: 4.7,
    reviews: 98,
    colors: [
      { name: "Putih", hex: "#FFFFFF" },
      { name: "Krem Mentega", hex: "#FFF0B8" },
    ],
    sizes: APPAREL_SIZES,
    isNew: true,
    isBestSeller: false,
    description:
      "Kaos oversize yang adem dengan grafis soda persik menyegarkan dalam warna oranye lembut dan biru. Masukkan ke celana, jadikan layer, pakai setiap hari.",
    details: ["100% katun combed", "Potongan oversize drop-shoulder", "Sablon water-based, lembut disentuh", "Bahan pre-shrunk, tidak menyusut"],
    image: "tops-3",
  },
  {
    id: "pastel-rainbow-cardigan",
    name: "Kardigan Pelangi Pastel",
    category: "tops",
    subcategory: "Kardigan",
    price: 229000,
    compareAt: 289000,
    rating: 4.9,
    reviews: 264,
    colors: [
      { name: "Pastel Campur", hex: "#CDE7D8" },
      { name: "Pink Blush", hex: "#F7C8D8" },
    ],
    sizes: APPAREL_SIZES,
    isNew: true,
    isBestSeller: true,
    description:
      "Rajutan gradasi impian yang melebur dari mint ke lavender ke blush, dihiasi kancing menyerupai mutiara. Layer tercantik yang akan kamu miliki.",
    details: ["Rajutan blend akrilik-wol yang lembut", "Kancing efek mutiara", "Potongan cropped santai", "Disarankan cuci tangan"],
    image: "tops-4",
  },
  {
    id: "lavender-stripe-shirt",
    name: "Kemeja Garis Lavender",
    category: "tops",
    subcategory: "Kemeja",
    price: 199000,
    compareAt: null,
    rating: 4.6,
    reviews: 71,
    colors: [
      { name: "Garis Lavender", hex: "#C9B8E8" },
      { name: "Garis Biru Muda", hex: "#A8D8F0" },
    ],
    sizes: APPAREL_SIZES,
    isNew: true,
    isBestSeller: false,
    description:
      "Kemeja oversize berkancing dengan garis lavender semanis permen. Pakai terbuka di atas kaos, dimasukkan ke kulot, atau diikat di pinggang.",
    details: ["Katun poplin ringan", "Potongan oversize boyfriend", "Kantong dada", "Kancing gaya mother-of-pearl"],
    image: "tops-5",
  },
  {
    id: "high-waist-wide-jeans",
    name: "Jeans Lebar Pinggang Tinggi",
    category: "bottoms",
    subcategory: "Jeans",
    price: 279000,
    compareAt: null,
    rating: 4.8,
    reviews: 503,
    colors: [
      { name: "Biru Klasik", hex: "#5B7FA6" },
      { name: "Cuci Terang", hex: "#A9C4DE" },
    ],
    sizes: APPAREL_SIZES,
    isNew: false,
    isBestSeller: true,
    description:
      "Jeans harian yang sempurna: pinggang tinggi, kaki lebar yang santai, dan warna vintage yang cocok dengan semua isi lemarimu.",
    details: ["Denim 12oz non-stretch", "Siluet high-rise kaki lebar", "Model lima kantong", "Panjang penuh, pas di atas sneakers"],
    image: "bottoms-1",
  },
  {
    id: "baby-blue-pleated-skirt",
    name: "Rok Plisket Biru Muda",
    category: "bottoms",
    subcategory: "Rok",
    price: 169000,
    compareAt: 219000,
    rating: 4.9,
    reviews: 388,
    colors: [
      { name: "Biru Muda", hex: "#A8D8F0" },
      { name: "Pink Blush", hex: "#F7C8D8" },
      { name: "Putih", hex: "#FFFFFF" },
    ],
    sizes: APPAREL_SIZES,
    isNew: true,
    isBestSeller: true,
    description:
      "Rok mini plisket biru muda yang siap berputar, dengan ban pinggang elastis yang nyaman dan celana pendek bawaan. Manis, sporty, dan super lucu.",
    details: ["Plisket yang mempertahankan bentuk", "Ban pinggang elastis", "Celana pendek pengaman bawaan", "Bahan anti kusut"],
    image: "bottoms-2",
  },
  {
    id: "cream-wide-culottes",
    name: "Kulot Lebar Krem",
    category: "bottoms",
    subcategory: "Kulot",
    price: 219000,
    compareAt: null,
    rating: 4.7,
    reviews: 187,
    colors: [
      { name: "Krem", hex: "#F3E9D2" },
      { name: "Biru Muda", hex: "#A8D8F0" },
    ],
    sizes: APPAREL_SIZES,
    isNew: false,
    isBestSeller: false,
    description:
      "Kulot kaki lebar yang flowy dalam warna krem hangat dengan lipatan depan dan kantong dalam. Cukup elegan untuk presentasi, cukup nyaman untuk seharian.",
    details: ["Pinggang tinggi dengan lipatan depan", "Kantong samping", "Bahan crepe yang adem", "Panjang cropped di mata kaki"],
    image: "bottoms-3",
  },
  {
    id: "classic-denim-mini-skirt",
    name: "Rok Mini Denim Klasik",
    category: "bottoms",
    subcategory: "Rok",
    price: 179000,
    compareAt: null,
    rating: 4.6,
    reviews: 64,
    colors: [
      { name: "Cuci Medium", hex: "#6E8FB4" },
      { name: "Cuci Terang", hex: "#A9C4DE" },
    ],
    sizes: APPAREL_SIZES,
    isNew: true,
    isBestSeller: false,
    description:
      "Rok mini denim A-line abadi dengan pinggang tinggi yang menyanjung. Padukan dengan blus balon kami atau kaos grafis dan sneakers chunky.",
    details: ["Denim katun yang kokoh", "Siluet A-line", "Kancing dan resleting", "Lubang ikat pinggang"],
    image: "bottoms-4",
  },
  {
    id: "blush-cargo-pants",
    name: "Celana Kargo Lebar Blush",
    category: "bottoms",
    subcategory: "Celana",
    price: 249000,
    compareAt: null,
    rating: 4.8,
    reviews: 142,
    colors: [
      { name: "Pink Blush", hex: "#F2D3DC" },
      { name: "Krem", hex: "#F3E9D2" },
    ],
    sizes: APPAREL_SIZES,
    isNew: true,
    isBestSeller: false,
    description:
      "Celana kargo blush lembut dengan kaki lebar yang bergoyang dan kantong samping lega. Kenyamanan street-style dengan sentuhan feminin.",
    details: ["Twill ringan", "Ban pinggang belakang elastis", "Empat kantong fungsional", "Ujung tali serut yang bisa diatur"],
    image: "bottoms-5",
  },
  {
    id: "pastel-mini-handbag",
    name: "Tas Mini Pastel",
    category: "accessories",
    subcategory: "Tas",
    price: 299000,
    compareAt: 379000,
    rating: 4.9,
    reviews: 421,
    colors: [
      { name: "Pink Blush", hex: "#F7C8D8" },
      { name: "Biru Muda", hex: "#A8D8F0" },
      { name: "Krem Mentega", hex: "#FFF0B8" },
    ],
    sizes: ONE_SIZE,
    isNew: false,
    isBestSeller: true,
    description:
      "Tas mini terstruktur dengan aksen emas, pegangan atas, dan tali rantai lepas-pasang. Muat ponsel, dompet, lip tint, dan mimpi-mimpimu.",
    details: ["Kulit vegan finishing pebbled", "Tali bahu rantai lepas-pasang", "Penutup flap magnet", "Kantong resleting dalam"],
    image: "accessories-1",
  },
  {
    id: "ribbon-bucket-hat",
    name: "Topi Bucket Pita",
    category: "accessories",
    subcategory: "Topi",
    price: 99000,
    compareAt: null,
    rating: 4.7,
    reviews: 156,
    colors: [
      { name: "Biru Muda", hex: "#A8D8F0" },
      { name: "Pink Blush", hex: "#F7C8D8" },
      { name: "Krem", hex: "#FFF3D6" },
    ],
    sizes: ONE_SIZE,
    isNew: true,
    isBestSeller: false,
    description:
      "Topi bucket hari cerah dengan bordir pita kecil. Bisa dilipat, mudah dibawa, dan langsung membuat outfit jadi istimewa.",
    details: ["Detail bordir pita", "Bisa dilipat untuk bepergian", "Twill katun yang adem", "Satu ukuran untuk kebanyakan"],
    image: "accessories-2",
  },
  {
    id: "pearl-pendant-necklace",
    name: "Kalung Liontin Mutiara",
    category: "accessories",
    subcategory: "Kalung",
    price: 119000,
    compareAt: null,
    rating: 4.8,
    reviews: 298,
    colors: [{ name: "Putih Mutiara", hex: "#F6F1E7" }],
    sizes: ONE_SIZE,
    isNew: false,
    isBestSeller: true,
    description:
      "Untaian mutiara imitasi berkilau yang anggun dengan satu liontin tetes emas. Sentuhan akhir untuk blus, gaun, dan kencan malammu.",
    details: ["Manik mutiara kaca", "Liontin dan pengait warna emas", "Rantai 40cm + ekstensi 5cm", "Bebas nikel, ramah kulit"],
    image: "accessories-3",
  },
  {
    id: "pastel-minimal-watch",
    name: "Jam Tangan Minimalis Pastel",
    category: "accessories",
    subcategory: "Jam Tangan",
    price: 349000,
    compareAt: 429000,
    rating: 4.7,
    reviews: 203,
    colors: [
      { name: "Pink Blush", hex: "#F7C8D8" },
      { name: "Biru Muda", hex: "#A8D8F0" },
      { name: "Lavender", hex: "#C9B8E8" },
      { name: "Putih", hex: "#FFFFFF" },
    ],
    sizes: ONE_SIZE,
    isNew: false,
    isBestSeller: false,
    description:
      "Jam tangan ramping minimalis dengan tali pastel lembut dan casing rose gold. Menunjukkan waktu, cocok dengan segalanya, panen pujian.",
    details: ["Mesin quartz Jepang", "Casing rose gold 32mm", "Tali silikon lembut", "Tahan percikan air"],
    image: "accessories-4",
  },
  {
    id: "satin-bow-hair-clips",
    name: "Jepit Rambut Pita Satin (Isi 2)",
    category: "accessories",
    subcategory: "Aksesori Rambut",
    price: 49000,
    compareAt: null,
    rating: 4.9,
    reviews: 612,
    colors: [
      { name: "Krem", hex: "#FFF3D6" },
      { name: "Pink Blush", hex: "#F7C8D8" },
      { name: "Merah Ceri", hex: "#C0392B" },
      { name: "Hitam", hex: "#222222" },
    ],
    sizes: ONE_SIZE,
    isNew: true,
    isBestSeller: true,
    description:
      "Pita satin oversize pada jepit buaya yang kokoh. Satu untuk tiap sisi, atau berbagi dengan sahabatmu — cantik seketika, tanpa usaha.",
    details: ["Isi 2 pita serasi", "Pita satin mengilap", "Jepit buaya cengkeraman kuat", "Lembut di rambut, tidak menarik"],
    image: "accessories-5",
  },
  {
    id: "marshmallow-chunky-sneakers",
    name: "Sneakers Chunky Marshmallow",
    category: "footwear",
    subcategory: "Sneakers",
    price: 399000,
    compareAt: 499000,
    rating: 4.9,
    reviews: 534,
    colors: [
      { name: "Putih Pastel", hex: "#F4F6F8" },
      { name: "Pink Blush", hex: "#F7C8D8" },
    ],
    sizes: SHOE_SIZES,
    isNew: false,
    isBestSeller: true,
    description:
      "Sneakers chunky selembut awan dengan aksen pastel mint dan lavender. Menambah tinggi, cocok dengan semua outfit, terasa seperti berjalan di atas marshmallow.",
    details: ["Midsole EVA empuk", "Upper mesh yang adem", "Sol platform 4,5cm", "Ukuran sesuai standar"],
    image: "footwear-1",
  },
  {
    id: "glitter-platform-sandals",
    name: "Sandal Platform Glitter",
    category: "footwear",
    subcategory: "Sandal",
    price: 329000,
    compareAt: null,
    rating: 4.6,
    reviews: 88,
    colors: [
      { name: "Putih Mutiara", hex: "#F6F1E7" },
      { name: "Pink Blush", hex: "#F7C8D8" },
      { name: "Mint", hex: "#BFE6D2" },
    ],
    sizes: SHOE_SIZES,
    isNew: true,
    isBestSeller: false,
    description:
      "Platform wedge berkilau dengan tali T yang anggun. Tinggi siap pesta dengan sol yang mengejutkan nyaman dan stabil.",
    details: ["Platform wedge glitter", "Tali pergelangan kaki bisa diatur", "Insole empuk", "Hak 7cm dengan platform 3cm"],
    image: "footwear-2",
  },
  {
    id: "blush-ballet-flats",
    name: "Sepatu Flat Balet Blush",
    category: "footwear",
    subcategory: "Sepatu Flat",
    price: 249000,
    compareAt: null,
    rating: 4.8,
    reviews: 317,
    colors: [
      { name: "Pink Blush", hex: "#F3D9DE" },
      { name: "Krem", hex: "#FFF3D6" },
      { name: "Hitam", hex: "#222222" },
    ],
    sizes: SHOE_SIZES,
    isNew: false,
    isBestSeller: true,
    description:
      "Sepatu flat balet patent mengilap dengan pita kecil di ujung kaki. Item coquette wajib yang ditunggu-tunggu lemarimu.",
    details: ["Kulit vegan patent", "Detail pita di ujung kaki", "Alas kaki empuk", "Outsole karet fleksibel"],
    image: "footwear-3",
  },
  {
    id: "pastel-canvas-slip-ons",
    name: "Slip-On Kanvas Pastel",
    category: "footwear",
    subcategory: "Sneakers",
    price: 199000,
    compareAt: 259000,
    rating: 4.7,
    reviews: 176,
    colors: [
      { name: "Biru Muda", hex: "#A8D8F0" },
      { name: "Pink Blush", hex: "#F7C8D8" },
      { name: "Mint", hex: "#BFE6D2" },
    ],
    sizes: SHOE_SIZES,
    isNew: true,
    isBestSeller: false,
    description:
      "Sepatu slip-on kanvas mudah pakai dalam warna pastel permen dengan tali elastis — tanpa mengikat, tanpa ribet, tetap lucu. Sempurna untuk hari-hari di kampus.",
    details: ["Upper kanvas", "Tali elastis tanpa ikat", "Insole memory foam", "Bisa dicuci mesin"],
    image: "footwear-4",
  },
  {
    id: "noir-mary-jane-heels",
    name: "Heels Mary Jane Noir",
    category: "footwear",
    subcategory: "Heels",
    price: 359000,
    compareAt: null,
    rating: 4.8,
    reviews: 229,
    colors: [
      { name: "Hitam", hex: "#222222" },
      { name: "Krem", hex: "#FFF3D6" },
    ],
    sizes: SHOE_SIZES,
    isNew: false,
    isBestSeller: false,
    description:
      "Mary Jane hitam mengilap dengan hak blok chunky dan tali gesper manis. Cukup rapi untuk acara, cukup nyaman untuk berdansa.",
    details: ["Upper finishing patent", "Hak blok chunky 5cm", "Tali gesper bisa diatur", "Penopang lengkung empuk"],
    image: "footwear-5",
  },
];

export const productById = new Map(PRODUCTS.map((p) => [p.id, p]));

export const PROMO_CODE = "PRETTY10";
export const PROMO_RATE = 0.1;
export const FREE_SHIPPING_THRESHOLD = 300000;
export const SHIPPING_FEE = 15000;

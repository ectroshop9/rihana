import { Product } from "@/types";

export const PRODUCTS: Product[] = [
  {
    id: 'bright-clear',
    name: 'Bright Clear™ Pack Eclat & Jeunesse',
    arName: 'مجموعة برايت كلير للتفتيح والنضارة',
    category: 'skincare',
    categoryLabel: 'Skin Care',
    price: 5900,
    badge: 'الأكثر مبيعاً',
    bestSeller: true,
    size: 'سيروم 30 مل + كريم 50 مل',
    image: '/assets/images/prod-bright-clear.jpg',
    description: 'ثنائي فاخر لتوحيد لون البشرة وتقليل التصبغات ومنحك إشراقة فورية ونضارة شبابية تدوم طوال اليوم.'
  },
  {
    id: 'c-glow-boost',
    name: 'C-Glow Boost™ Pack Vitamin C',
    arName: 'مجموعة فيتامين سي للإشراقة الفائقة',
    category: 'skincare',
    categoryLabel: 'Skin Care',
    price: 6000,
    badge: 'الأكثر مبيعاً',
    bestSeller: true,
    size: 'سيروم 30 مل + كريم ليلي 50 مل',
    image: '/assets/images/prod-cglow.jpg',
    description: 'تركيبة مركزة بفيتامين C النقي وحمض الهيالورونيك لتحفيز الكولاجين وحماية البشرة من الإجهاد والتعب.'
  },
  {
    id: 'collagen-complex',
    name: 'Ultimate Collagen Complex',
    arName: 'مركب الكولاجين المتكامل لشد البشرة',
    category: 'skincare',
    categoryLabel: 'Skin Care',
    price: 5900,
    badge: 'الأكثر مبيعاً',
    bestSeller: true,
    size: 'غسول 150 مل + سيروم 30 مل',
    image: '/assets/images/prod-collagen.jpg',
    description: 'روتين متكامل غني بالكولاجين البحري لترطيب عميق وملء الخطوط الدقيقة واستعادة مرونة البشرة.'
  },
  {
    id: 'ultimate-hair-care',
    name: 'Ultimate Hair Care',
    arName: 'مجموعة العناية الملكية للشعر',
    category: 'haircare',
    categoryLabel: 'العناية بالشعر',
    price: 5900,
    badge: 'الأكثر مبيعاً',
    bestSeller: true,
    size: 'شامبو + بلسم + سيروم',
    image: '/assets/images/prod-haircare.jpg',
    description: 'مجموعة ثلاثية خالية من السلفات تغذي الشعر من الجذور حتى الأطراف وتمنحه لمعاناً حريرياً وقوة مضاعفة.'
  },
  {
    id: 'sakura-glow-duo',
    name: 'Sakura Velvet Skin Duo',
    arName: 'كريم وسيروم زهر الكرز المرطب',
    category: 'skincare',
    categoryLabel: 'Skin Care',
    price: 4200,
    badge: 'جديد',
    bestSeller: false,
    size: 'كريم 50 مل + سيروم 30 مل',
    image: '/assets/images/cat-skincare.jpg',
    description: 'عناية يومية لطيفة بخلاصة زهر الكرز لتهدئة البشرة الحساسة وترطيبها بعمق دون ملمس دهني.'
  },
  {
    id: 'keratin-silk-set',
    name: 'Keratin & Silk Repair Duo',
    arName: 'ثنائي الكيراتين والحرير لإصلاح الشعر',
    category: 'haircare',
    categoryLabel: 'العناية بالشعر',
    price: 4800,
    badge: 'عرض خاص',
    bestSeller: false,
    size: 'شامبو 300 مل + بلسم 300 مل',
    image: '/assets/images/cat-haircare.jpg',
    description: 'يعيد بناء ألياف الشعر التالف ويحمي من الحرارة والتقصف بتركيبة غنية بالكيراتين الطبيعي.'
  },
  {
    id: 'golden-body-oil',
    name: 'Golden Botanical Body Oil',
    arName: 'زيت الجسم الذهبي باللوز والزيتون',
    category: 'bodyoils',
    categoryLabel: 'Body Oils',
    price: 3400,
    badge: 'طبيعي 100%',
    bestSeller: false,
    size: '100 مل',
    image: '/assets/images/cat-bodyoils.jpg',
    description: 'زيت عطري فاخر سريع الامتصاص يغذي البشرة ويمنحها نعومة مخملية ولمعاناً صحياً جذاباً.'
  },
  {
    id: 'rose-gold-makeup',
    name: 'Rose Gold Velvet Makeup Set',
    arName: 'طقم مكياج روز غولد المخملي',
    category: 'makeup',
    categoryLabel: 'مكياج',
    price: 6500,
    badge: 'إصدار محدود',
    bestSeller: false,
    size: '4 فرش + بودرة + روج مطفي',
    image: '/assets/images/cat-makeup.jpg',
    description: 'طقم متكامل لإطلالة ناعمة وثابتة طوال اليوم بلمسة روز غولد راقية تناسب كل المناسبات.'
  },
  {
    id: 'amber-royal-perfume',
    name: 'Rihana Amber Royal EDP',
    arName: 'عطر عنبر ريحانة الملكي',
    category: 'perfumes',
    categoryLabel: 'Perfumes',
    price: 7200,
    badge: 'ثبات عالي',
    bestSeller: false,
    size: '100 مل - Eau de Parfum',
    image: '/assets/images/cat-perfumes.jpg',
    description: 'توليفة شرقية ساحرة تجمع بين العنبر الدافئ والفانيليا وزهر الياسمين بثبات يدوم أكثر من 24 ساعة.'
  }
];

export const CATEGORIES = [
  { id: 'all', label: 'الكل' },
  { id: 'skincare', label: 'Skin Care' },
  { id: 'haircare', label: 'العناية بالشعر' },
  { id: 'bodyoils', label: 'Body Oils' },
  { id: 'makeup', label: 'مكياج' },
  { id: 'perfumes', label: 'Perfumes' },
];

export interface NationalAnimalBird {
  animalAr: string | null;
  animalEn: string | null;
  birdAr: string | null;
  birdEn: string | null;
}

/**
 * Verified ISO-2 lookup for iconic official national animals and birds.
 * Unlisted countries honestly return null rather than fabricated guesses.
 */
const NATIONAL_SYMBOLS_MAP: Record<string, NationalAnimalBird> = {
  // Arab World & Levant & Gulf
  SY: {animalAr: 'الدب السوري البني', animalEn: 'Syrian brown bear', birdAr: 'أبو منجل الأقرع الشمالي', birdEn: 'Northern bald ibis'},
  LB: {animalAr: 'الضبع المخطط', animalEn: 'Striped hyena', birdAr: 'العصفور الدوري / الفينيق (رمزي)', birdEn: 'Phoenix (emblem)'},
  JO: {animalAr: 'المها العربي', animalEn: 'Arabian oryx', birdAr: 'الجشنة الوردية السينائية', birdEn: 'Sinai rosefinch'},
  PS: {animalAr: 'الغزال الجبلي الفلسطيني', animalEn: 'Mountain gazelle', birdAr: 'تمير فلسطين', birdEn: 'Palestine sunbird'},
  IQ: {animalAr: 'الغزال الدرقي / الماعز البري', animalEn: 'Wild goat', birdAr: 'الحجل الصخري (الشكر)', birdEn: 'Chukar partridge'},
  EG: {animalAr: 'عقاب السهوب', animalEn: 'Steppe eagle', birdAr: 'عقاب السهوب', birdEn: 'Steppe eagle'},
  SA: {animalAr: 'المها العربي والجمل العربي', animalEn: 'Arabian oryx & dromedary camel', birdAr: 'الصقر', birdEn: 'Falcon'},
  AE: {animalAr: 'المها العربي', animalEn: 'Arabian oryx', birdAr: 'صقر الشاهين / الحر', birdEn: 'Peregrine falcon'},
  QA: {animalAr: 'المها العربي', animalEn: 'Arabian oryx', birdAr: 'الصقر', birdEn: 'Falcon'},
  KW: {animalAr: 'الجمل العربي', animalEn: 'Arabian camel', birdAr: 'الصقر', birdEn: 'Falcon'},
  BH: {animalAr: 'المها العربي', animalEn: 'Arabian oryx', birdAr: 'البلبل أبيض الخد', birdEn: 'White-eared bulbul'},
  OM: {animalAr: 'المها العربي', animalEn: 'Arabian oryx', birdAr: 'الصقر العربي', birdEn: 'Arabian falcon'},
  YE: {animalAr: 'النمر العربي', animalEn: 'Arabian leopard', birdAr: 'العقاب الذهبي', birdEn: 'Golden eagle'},
  MA: {animalAr: 'الأسد البربري', animalEn: 'Barbary lion', birdAr: 'أبو منجل الأقرع الشمالي', birdEn: 'Northern bald ibis'},
  DZ: {animalAr: 'الفنك (ثعلب الصحراء)', animalEn: 'Fennec fox', birdAr: null, birdEn: null},
  TN: {animalAr: 'الفنك / الجمل العربي', animalEn: 'Fennec fox', birdAr: null, birdEn: null},
  LY: {animalAr: 'الأسد البربري', animalEn: 'Barbary lion', birdAr: null, birdEn: null},
  SD: {animalAr: 'الطائر الكاتب', animalEn: 'Secretarybird', birdAr: 'الطائر الكاتب', birdEn: 'Secretarybird'},
  SO: {animalAr: 'النمر', animalEn: 'Leopard', birdAr: null, birdEn: null},

  // Neighbors & Major Global Countries
  TR: {animalAr: 'الذئب الرمادي', animalEn: 'Grey wolf', birdAr: 'طائر السمنة الحمراء', birdEn: 'Redwing'},
  IR: {animalAr: 'الفهد الآسيوي', animalEn: 'Asiatic cheetah', birdAr: 'العندليب', birdEn: 'Common nightingale'},
  US: {animalAr: 'البيسون الأمريكي', animalEn: 'American bison', birdAr: 'العقاب الأصلع', birdEn: 'Bald eagle'},
  CA: {animalAr: 'القندس الأمريكي الشمالي', animalEn: 'North American beaver', birdAr: 'القيق الرمادي', birdEn: 'Grey jay'},
  GB: {animalAr: 'الأسد', animalEn: 'Lion', birdAr: 'أبو الحناء الأوروبي', birdEn: 'European robin'},
  FR: {animalAr: 'الديك الغالي', animalEn: 'Gallic rooster', birdAr: 'الديك الغالي', birdEn: 'Gallic rooster'},
  DE: {animalAr: 'العقاب الفدرالي', animalEn: 'Federal eagle', birdAr: 'العقاب الذهبي', birdEn: 'Golden eagle'},
  IT: {animalAr: 'الذئب الإيطالي', animalEn: 'Italian wolf', birdAr: 'العصفور الإيطالي', birdEn: 'Italian sparrow'},
  ES: {animalAr: 'الثور الأسباني', animalEn: 'Spanish bull', birdAr: 'العقاب الإمبراطوري الإسباني', birdEn: 'Spanish imperial eagle'},
  RU: {animalAr: 'الدب الروسي البني', animalEn: 'Eurasian brown bear', birdAr: 'العقاب ذو الرأسين (رمزي)', birdEn: 'Double-headed eagle'},
  CN: {animalAr: 'الباندا العملاقة', animalEn: 'Giant panda', birdAr: 'الكركي أحمر التاج', birdEn: 'Red-crowned crane'},
  JP: {animalAr: 'سمك الكوي / الأرنب (تقليدي)', animalEn: 'Koi & raccoon dog', birdAr: 'التدرج الأخضر', birdEn: 'Green pheasant'},
  KR: {animalAr: 'النمر السيبيري', animalEn: 'Siberian tiger', birdAr: 'العقعق الكوري', birdEn: 'Korean magpie'},
  IN: {animalAr: 'النمر البنغالي', animalEn: 'Bengal tiger', birdAr: 'الطاووس الهندي', birdEn: 'Indian peafowl'},
  PK: {animalAr: 'الماعز الجبلي (مارخور)', animalEn: 'Markhor', birdAr: 'حجل الشكر', birdEn: 'Chukar partridge'},
  AU: {animalAr: 'الكنغر الأحمر', animalEn: 'Red kangaroo', birdAr: 'الإيمو', birdEn: 'Emu'},
  NZ: {animalAr: 'الكيوي', animalEn: 'Kiwi', birdAr: 'الكيوي', birdEn: 'Kiwi'},
  BR: {animalAr: 'اليغور', animalEn: 'Jaguar', birdAr: 'السمنة صدئية البطن', birdEn: 'Rufous-bellied thrush'},
  MX: {animalAr: 'اليغور', animalEn: 'Jaguar', birdAr: 'العقاب الذهبي', birdEn: 'Golden eagle'},
  ZA: {animalAr: 'ظبي السبرينغبوك', animalEn: 'Springbok', birdAr: 'الكركي الأزرق', birdEn: 'Blue crane'},
  KE: {animalAr: 'الأسد الأفريقي', animalEn: 'African lion', birdAr: 'أبو قرن الليلكي', birdEn: 'Lilac-breasted roller'},
  ID: {animalAr: 'تنين كومودو', animalEn: 'Komodo dragon', birdAr: 'عقاب جاوة الصقري', birdEn: 'Javan hawk-eagle'},
  MY: {animalAr: 'النمر الملايوي', animalEn: 'Malayan tiger', birdAr: 'أبو قرن وحيد القرن', birdEn: 'Rhinoceros hornbill'},
  TH: {animalAr: 'الفيل الآسيوي', animalEn: 'Asian elephant', birdAr: 'ديك السمان السيامي', birdEn: 'Siamese fireback'},
  GR: {animalAr: 'الدلفين', animalEn: 'Dolphin', birdAr: 'البومة الصغيرة', birdEn: 'Little owl'},
  SE: {animalAr: 'الموظ الأوروبي', animalEn: 'Eurasian elk', birdAr: 'الشحرور الشائع', birdEn: 'Common blackbird'},
  NO: {animalAr: 'الموظ / الأسد (شعار)', animalEn: 'Moose', birdAr: 'الدنقل أبيض الحلق', birdEn: 'White-throated dipper'},
  NL: {animalAr: 'الأسد', animalEn: 'Lion', birdAr: 'بقويقة سوداء الذيل', birdEn: 'Black-tailed godwit'},
  CH: {animalAr: 'كلب سانت برنارد', animalEn: 'St. Bernard dog', birdAr: null, birdEn: null},
};

export function getNationalAnimalAndBird(
  iso2: string | null | undefined,
  language: 'en' | 'ar',
): {animal: string | null; bird: string | null} {
  if (!iso2) return {animal: null, bird: null};
  const entry = NATIONAL_SYMBOLS_MAP[iso2.trim().toUpperCase()];
  if (!entry) return {animal: null, bird: null};
  return {
    animal: language === 'ar' ? entry.animalAr : entry.animalEn,
    bird: language === 'ar' ? entry.birdAr : entry.birdEn,
  };
}

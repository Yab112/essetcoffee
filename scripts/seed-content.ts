// Seeds the website content (origins, coffees, posts, team, settings) from the
// copy on the previous esetcoffee.com site. Safe to re-run: rows are upserted by
// slug/key, so edits made in the admin to *other* fields are overwritten only
// when you pass --force.
//
//   pnpm db:seed-content          # insert what's missing
//   pnpm db:seed-content --force  # overwrite seeded rows with this file
import { config } from "dotenv";
import pg from "pg";
import { DataSource } from "typeorm";
import {
  CoffeeEntity,
  InquiryEntity,
  OriginEntity,
  PostEntity,
  SettingEntity,
  TeamMemberEntity,
  type Coffee,
  type Origin,
  type Post,
  type Setting,
  type TeamMember,
} from "../src/lib/db/content-entities";
import { CategoryEntity, FeedbackEntity } from "../src/lib/db/entities";

config({ path: ".env.local" });
config();

const force = process.argv.includes("--force");
import { PHOTOS } from "../src/lib/photos";


// Main Ethiopian harvest runs roughly October to January.
const MAIN_HARVEST = [10, 11, 12, 1];

const origins: Omit<Origin, "id" | "createdAt" | "updatedAt" | "coffees">[] = [
  {
    slug: "yirgacheffe",
    name: { en: "Yirgacheffe", ar: "يرغاتشيفي", zh: "耶加雪菲", am: "ይርጋጨፌ" },
    summary: {
      en: "Delicate, floral and tea-like coffees with bright citrus acidity, from the highlands of Gedeo.",
      ar: "قهوة رقيقة بنكهات زهرية تشبه الشاي وحموضة حمضيات زاهية من مرتفعات جيديو.",
      zh: "来自格德奥高地，口感细腻，带有花香与茶感，柑橘酸质明亮。",
      am: "ከጌዴኦ ደጋማ ቦታዎች የሚገኝ ስስ፣ የአበባ መዓዛ ያለው እና ሻይ መሰል ቡና።",
    },
    story: {
      en: "Yirgacheffe is where many buyers first meet Ethiopian coffee. Smallholders grow heirloom varieties under shade at high altitude, and most cherry is delivered to washing stations the same day it is picked. Washed lots are clean and floral, with jasmine, bergamot and lemon; naturals carry stone fruit and berry sweetness.",
    },
    altitudeMin: 1700,
    altitudeMax: 2200,
    harvestMonths: MAIN_HARVEST,
    profile: { en: "Jasmine, Bergamot, Lemon, Black tea" },
    zone: { en: "Gedeo Zone, South Ethiopia" },
    keyAreas: "Yirgacheffe, Kochere, Gedeb, Wenago",
    varieties: "Ethiopian landraces (Kurume, Dega, Wolisho), JARC 74110 and 74112",
    processes: ["washed", "natural"],
    grades: "G1–G2",
    soil: { en: "Deep, fertile red-brown soils under shade trees" },
    rainfall: "1,200–1,800 mm",
    acidity: 5,
    body: 2,
    sweetness: 3,
    bestFor: { en: "Light-roast filter and single-origin menus; washed lots for clarity, naturals for berry-led espresso." },
    ourWork: { en: "We buy from partner washing stations in Gedeo and cup every lot before it goes on our offer list." },
    lat: 6.16,
    lng: 38.2,
    image: PHOTOS.cherriesBranch,
    published: true,
    sortOrder: 1,
  },
  {
    slug: "sidama",
    name: { en: "Sidama", ar: "سيداما", zh: "西达摩", am: "ሲዳማ" },
    summary: {
      en: "Full, sweet and complex coffees from Bensa and the volcanic hills of Sidama — home of our own farm.",
      ar: "قهوة غنية وحلوة ومعقدة من بنسا وتلال سيداما البركانية، حيث تقع مزرعتنا.",
      zh: "来自本萨及西达摩火山丘陵，醇厚、甜感丰富、层次复杂——这里也是我们自有农场所在地。",
      am: "ከቤንሳ እና ከሲዳማ እሳተ ገሞራማ ኮረብታዎች የሚገኝ ሙሉ፣ ጣፋጭ ቡና — የራሳችን እርሻ የሚገኝበት።",
    },
    story: {
      en: "Our farm sits in Sidama Bensa at 1,500–1,700 m, on rich volcanic soil with a microclimate that has produced exceptional coffee for generations. Sidama coffees balance sweetness and acidity, with fruit and floral notes over a full, rounded body.",
    },
    altitudeMin: 1500,
    altitudeMax: 2220,
    harvestMonths: MAIN_HARVEST,
    profile: { en: "Stone fruit, Floral, Brown sugar, Citrus" },
    zone: { en: "Sidama Region" },
    keyAreas: "Bensa, Aroresa, Bona Zuria, Shebedino",
    varieties: "Ethiopian landraces, JARC 74158",
    processes: ["washed", "natural"],
    grades: "G1–G4",
    soil: { en: "Volcanic red-brown loam" },
    rainfall: "1,200–1,600 mm",
    acidity: 4,
    body: 3,
    sweetness: 4,
    bestFor: { en: "Versatile: single-origin filter and espresso, and the backbone of premium Ethiopian blends." },
    ourWork: { en: "Home of Eset Farm: 150 hectares in Bensa, where our own teams pick and dry. We also buy from partner stations nearby." },
    lat: 6.6,
    lng: 38.75,
    image: PHOTOS.aerialRidge,
    published: true,
    sortOrder: 2,
  },
  {
    slug: "guji",
    name: { en: "Guji", ar: "غوجي", zh: "古吉", am: "ጉጂ" },
    summary: {
      en: "Sweet, caramel-like coffees with fruit and florals, grown in the forested south.",
      ar: "قهوة حلوة بنكهة الكراميل مع فواكه وزهور، تُزرع في الجنوب الحرجي.",
      zh: "生长于南部林区，甜感如焦糖，伴有果香与花香。",
      am: "በደቡብ ደን አካባቢ የሚበቅል ጣፋጭ፣ ካራሜል መሰል ቡና።",
    },
    story: {
      en: "Guji coffees are known for sweetness and a smooth, full body. High-altitude forest farms and careful drying give naturals with ripe berry and tropical fruit, and washed lots with peach and florals.",
    },
    altitudeMin: 1500,
    altitudeMax: 2300,
    harvestMonths: MAIN_HARVEST,
    profile: { en: "Caramel, Berry, Peach, Floral" },
    zone: { en: "Guji Zone, Oromia" },
    keyAreas: "Hambela Wamena, Shakiso, Uraga, Odo Shakiso",
    varieties: "Ethiopian landraces (Kurume, Wolisho), JARC 74110 and 74112",
    processes: ["natural", "washed"],
    grades: "G1–G2",
    soil: { en: "Deep red clay loam in semi-forest" },
    rainfall: "1,200–1,800 mm",
    acidity: 4,
    body: 3,
    sweetness: 5,
    bestFor: { en: "Fruit-forward naturals for espresso and filter; a favourite for competition-style and seasonal menus." },
    ourWork: { en: "We source naturals and washed lots from partner suppliers in Hambela and Shakiso." },
    lat: 5.8,
    lng: 38.95,
    image: PHOTOS.handCherries,
    published: true,
    sortOrder: 3,
  },
  {
    slug: "harar",
    name: { en: "Harar", ar: "هرر", zh: "哈拉尔", am: "ሐረር" },
    summary: {
      en: "Bold, winey, dry-processed coffees with chocolate and a powerful aroma, from the eastern highlands.",
      ar: "قهوة جريئة بطابع النبيذ، مجففة طبيعياً، بنكهة الشوكولاتة ورائحة قوية من المرتفعات الشرقية.",
      zh: "来自东部高地的日晒咖啡，浓郁、带酒香与巧克力风味，香气强烈。",
      am: "ከምሥራቅ ደጋማ ቦታዎች የሚገኝ ጠንካራ፣ የወይን ጣዕም ያለው እና ቸኮሌት መሰል ቡና።",
    },
    story: {
      en: "Harar is one of the oldest coffee regions in the world. Coffee here is almost all naturally processed, dried in the cherry, which gives the region's signature blueberry, wine and dark chocolate character.",
    },
    altitudeMin: 1400,
    altitudeMax: 2100,
    harvestMonths: MAIN_HARVEST,
    profile: { en: "Blueberry, Wine, Dark chocolate, Spice" },
    zone: { en: "East and West Hararghe Zones, Oromia" },
    keyAreas: "Deder, Gara Muleta, Habro, Kurfa Chele",
    varieties: "Harar Longberry and Shortberry landraces",
    processes: ["natural"],
    grades: "G3–G5",
    soil: { en: "Sandy loam on dry eastern highlands" },
    rainfall: "700–1,000 mm",
    acidity: 2,
    body: 5,
    sweetness: 3,
    bestFor: { en: "Bold, winey naturals for espresso blends and for traditional markets across the Gulf and Middle East." },
    ourWork: { en: "We buy dry-processed Harar through suppliers in the eastern highlands, selected for our Middle East buyers." },
    lat: 9.1,
    lng: 41.7,
    image: PHOTOS.dryingBedsClose,
    published: true,
    sortOrder: 4,
  },
  {
    slug: "limu",
    name: { en: "Limu", ar: "ليمو", zh: "利姆", am: "ሊሙ" },
    summary: {
      en: "Fruity, floral, well-balanced washed coffees from the west.",
      ar: "قهوة مغسولة متوازنة بنكهات فاكهية وزهرية من الغرب.",
      zh: "来自西部的水洗咖啡，果香与花香平衡。",
      am: "ከምዕራብ የሚገኝ ፍራፍሬያማ፣ የአበባ መዓዛ ያለው እና ሚዛናዊ የታጠበ ቡና።",
    },
    story: {
      en: "Limu sits in the lush west of Ethiopia. Its washed coffees are known for vibrant fruit, balanced acidity and soft floral undertones.",
    },
    altitudeMin: 1600,
    altitudeMax: 1900,
    harvestMonths: MAIN_HARVEST,
    profile: { en: "Red fruit, Floral, Honey, Balanced" },
    zone: { en: "Jimma Zone, Oromia" },
    keyAreas: "Limu Kosa, Limu Seka",
    varieties: "Ethiopian landraces, JARC 74110 and 74112",
    processes: ["washed"],
    grades: "G2",
    soil: { en: "Well-drained red-brown loam" },
    rainfall: "1,500–2,000 mm",
    acidity: 3,
    body: 3,
    sweetness: 4,
    bestFor: { en: "Balanced washed coffees for single origin and for adding brightness to blends." },
    ourWork: { en: "We buy washed Limu from partner stations and keep each station's lots separate." },
    lat: 8.05,
    lng: 37.15,
    image: PHOTOS.cherriesSunlit,
    published: true,
    sortOrder: 5,
  },
  {
    slug: "jimma",
    name: { en: "Jimma", ar: "جيما", zh: "吉玛", am: "ጅማ" },
    summary: {
      en: "Earthy, full-bodied coffees with an intense aroma — dependable for blends and commercial programs.",
      ar: "قهوة ترابية كاملة القوام برائحة قوية، مناسبة للخلطات والبرامج التجارية.",
      zh: "泥土气息、醇厚饱满、香气浓烈，是拼配与商业项目的可靠之选。",
      am: "ለቅይጥ እና ለንግድ ፕሮግራሞች አስተማማኝ የሆነ፣ ሙሉ ጣዕም ያለው ቡና።",
    },
    story: {
      en: "Jimma is one of Ethiopia's largest producing areas. Its mostly natural coffees are earthy and full-bodied with an intense aroma, and form the backbone of many blends.",
    },
    altitudeMin: 1400,
    altitudeMax: 2000,
    harvestMonths: MAIN_HARVEST,
    profile: { en: "Cocoa, Earthy, Spice, Full body" },
    zone: { en: "Jimma Zone, Oromia" },
    keyAreas: "Agaro, Gera, Gomma, Mana",
    varieties: "Ethiopian forest and garden landraces",
    processes: ["natural", "washed"],
    grades: "G4–G5",
    soil: { en: "Forest soils with high organic matter" },
    rainfall: "1,500–2,200 mm",
    acidity: 2,
    body: 4,
    sweetness: 3,
    bestFor: { en: "Dependable naturals for commercial blends and volume programmes, with washed specialty from Agaro and Gera." },
    ourWork: { en: "We supply Jimma naturals for commercial buyers who need consistent volume across the season." },
    lat: 7.67,
    lng: 36.83,
    image: PHOTOS.dryingBedsBlue,
    published: true,
    sortOrder: 6,
  },
  {
    slug: "bale",
    name: { en: "Bale Mountains", ar: "جبال بالي", zh: "巴莱山", am: "ባሌ ተራሮች" },
    summary: {
      en: "Smooth, citrusy and floral high-altitude coffees from the cool Bale Mountains.",
      ar: "قهوة ناعمة بنكهة الحمضيات والزهور من مرتفعات جبال بالي الباردة.",
      zh: "来自凉爽的巴莱山高海拔产区，顺滑，带柑橘与花香。",
      am: "ከቀዝቃዛው የባሌ ተራሮች የሚገኝ ለስላሳ፣ የሎሚ እና የአበባ መዓዛ ያለው ቡና።",
    },
    story: {
      en: "Coffee in the Bale Mountains grows in forest at some of the highest altitudes in Ethiopia. The cool climate slows ripening and gives a bright citrus acidity with clean florals.",
    },
    altitudeMin: 1700,
    altitudeMax: 2400,
    harvestMonths: MAIN_HARVEST,
    profile: { en: "Citrus, Floral, Clean, Bright" },
    zone: { en: "Bale Zone, Oromia" },
    keyAreas: "Harenna forest, Delo Mena",
    varieties: "Wild and semi-forest landraces",
    processes: ["natural", "washed"],
    grades: "G1–G3",
    soil: { en: "Forest humus over volcanic soils" },
    rainfall: "900–1,500 mm",
    acidity: 4,
    body: 3,
    sweetness: 4,
    bestFor: { en: "Rare, story-led micro lots from one of Ethiopia's newest specialty origins." },
    ourWork: { en: "We buy small lots from the Harenna forest area when quality allows — ask us what is available this season." },
    lat: 6.55,
    lng: 39.7,
    image: PHOTOS.aerialValley,
    published: true,
    sortOrder: 7,
  },
];

type CoffeeSeed = Omit<Coffee, "id" | "createdAt" | "updatedAt" | "origin" | "originId"> & { originSlug: string };

const coffee = (c: Partial<CoffeeSeed> & Pick<CoffeeSeed, "slug" | "lotCode" | "name" | "originSlug" | "process" | "grade">): CoffeeSeed => ({
  locality: null,
  tier: "specialty",
  altitudeMin: null,
  altitudeMax: null,
  varieties: "Ethiopian heirloom",
  cupScore: null,
  notes: {},
  description: {},
  cropYear: "2025/26",
  bagSize: "60 kg jute, GrainPro lined",
  bagsAvailable: null,
  status: "at_origin",
  certifications: [],
  images: [],
  featured: false,
  published: true,
  sortOrder: 0,
  ...c,
});

const coffees: CoffeeSeed[] = [
  coffee({
    slug: "yirgacheffe-g1-washed",
    lotCode: "ESC-YRG-G1-W",
    name: { en: "Yirgacheffe Grade 1 Washed", ar: "يرغاتشيفي درجة 1 مغسولة", zh: "耶加雪菲 G1 水洗", am: "ይርጋጨፌ ደረጃ 1 የታጠበ" },
    originSlug: "yirgacheffe",
    process: "washed",
    grade: "G1",
    altitudeMin: 1800,
    altitudeMax: 2200,
    notes: { en: "Jasmine, Bergamot, Lemon, Black tea" },
    description: {
      en: "Delicate and tea-like, with a bright citrus acidity and a clean floral finish. A refreshing, elegant coffee for single-origin menus.",
    },
    images: [PHOTOS.cherriesBranch, PHOTOS.handCherries],
    featured: true,
    sortOrder: 1,
  }),
  coffee({
    slug: "yirgacheffe-g1-natural",
    lotCode: "ESC-YRG-G1-N",
    name: { en: "Yirgacheffe Grade 1 Natural", ar: "يرغاتشيفي درجة 1 طبيعية", zh: "耶加雪菲 G1 日晒", am: "ይርጋጨፌ ደረጃ 1 ተፈጥሯዊ" },
    originSlug: "yirgacheffe",
    process: "natural",
    grade: "G1",
    altitudeMin: 1800,
    altitudeMax: 2200,
    notes: { en: "Blueberry, Strawberry, Florals, Cacao nib" },
    description: { en: "Dried slowly on raised beds for a sweet, fruit-forward cup with florals and a syrupy body." },
    images: [PHOTOS.dryingBedsClose, PHOTOS.handCherries],
    featured: true,
    sortOrder: 2,
  }),
  coffee({
    slug: "sidama-bensa-g1-natural",
    lotCode: "ESC-SID-BNS-N",
    name: { en: "Sidama Bensa Natural — Eset Farm", ar: "سيداما بنسا طبيعية — مزرعة إيست", zh: "西达摩 本萨 日晒 — Eset 农场", am: "ሲዳማ ቤንሳ ተፈጥሯዊ — እሴት እርሻ" },
    originSlug: "sidama",
    locality: "Bensa, Sidama",
    process: "natural",
    grade: "G1",
    altitudeMin: 1500,
    altitudeMax: 1700,
    notes: { en: "Peach, Raspberry, Brown sugar, Floral" },
    description: {
      en: "From our own 150-hectare farm in Bensa. Volcanic soil and a steady microclimate give a sweet, complex cup with ripe fruit and a rounded body. Fully traceable to the farm.",
    },
    images: [PHOTOS.aerialRidge, PHOTOS.dryingBedsAerial],
    featured: true,
    sortOrder: 3,
  }),
  coffee({
    slug: "sidama-g2-washed",
    lotCode: "ESC-SID-G2-W",
    name: { en: "Sidama Grade 2 Washed", ar: "سيداما درجة 2 مغسولة", zh: "西达摩 G2 水洗", am: "ሲዳማ ደረጃ 2 የታጠበ" },
    originSlug: "sidama",
    process: "washed",
    grade: "G2",
    tier: "premium",
    altitudeMin: 1600,
    altitudeMax: 2220,
    notes: { en: "Citrus, Milk chocolate, Floral, Sweet" },
    description: { en: "Full body and a complex sweetness with balanced acidity. A versatile coffee for espresso and filter." },
    images: [PHOTOS.cherriesSunlit],
    sortOrder: 4,
  }),
  coffee({
    slug: "guji-g1-natural",
    lotCode: "ESC-GUJ-G1-N",
    name: { en: "Guji Grade 1 Natural", ar: "غوجي درجة 1 طبيعية", zh: "古吉 G1 日晒", am: "ጉጂ ደረጃ 1 ተፈጥሯዊ" },
    originSlug: "guji",
    process: "natural",
    grade: "G1",
    altitudeMin: 1900,
    altitudeMax: 2300,
    notes: { en: "Caramel, Blackberry, Tropical fruit, Floral" },
    description: { en: "Sweet and caramel-like with fruity and floral undertones, on a smooth, full-bodied texture." },
    images: [PHOTOS.handCherries],
    featured: true,
    sortOrder: 5,
  }),
  coffee({
    slug: "limu-g2-washed",
    lotCode: "ESC-LIM-G2-W",
    name: { en: "Limu Grade 2 Washed", ar: "ليمو درجة 2 مغسولة", zh: "利姆 G2 水洗", am: "ሊሙ ደረጃ 2 የታጠበ" },
    originSlug: "limu",
    process: "washed",
    grade: "G2",
    tier: "premium",
    altitudeMin: 1600,
    altitudeMax: 1900,
    notes: { en: "Red apple, Floral, Honey, Balanced" },
    description: { en: "Vibrant fruit and balanced acidity with floral undertones — smooth and refreshing." },
    images: [PHOTOS.cherriesSunlit],
    sortOrder: 6,
  }),
  coffee({
    slug: "bale-g1-washed",
    lotCode: "ESC-BAL-G1-W",
    name: { en: "Bale Mountains Grade 1 Washed", ar: "جبال بالي درجة 1 مغسولة", zh: "巴莱山 G1 水洗", am: "ባሌ ተራሮች ደረጃ 1 የታጠበ" },
    originSlug: "bale",
    process: "washed",
    grade: "G1",
    altitudeMin: 1700,
    altitudeMax: 2400,
    notes: { en: "Lemon, Jasmine, Stone fruit, Clean" },
    description: { en: "Smooth with bright citrus acidity and floral notes, shaped by the cool, high-altitude forest." },
    images: [PHOTOS.aerialValley],
    sortOrder: 7,
  }),
  coffee({
    slug: "harar-g4-natural",
    lotCode: "ESC-HAR-G4-N",
    name: { en: "Harar Grade 4 Natural", ar: "هرر درجة 4 طبيعية", zh: "哈拉尔 G4 日晒", am: "ሐረር ደረጃ 4 ተፈጥሯዊ" },
    originSlug: "harar",
    process: "natural",
    grade: "G4",
    tier: "commercial",
    altitudeMin: 1400,
    altitudeMax: 2100,
    notes: { en: "Blueberry, Wine, Dark chocolate, Spice" },
    description: { en: "Bold and robust with an earthy, winey and chocolatey character. A classic for espresso blends." },
    images: [PHOTOS.dryingBedsClose],
    sortOrder: 8,
  }),
  coffee({
    slug: "jimma-g5-natural",
    lotCode: "ESC-JIM-G5-N",
    name: { en: "Jimma Grade 5 Natural", ar: "جيما درجة 5 طبيعية", zh: "吉玛 G5 日晒", am: "ጅማ ደረጃ 5 ተፈጥሯዊ" },
    originSlug: "jimma",
    process: "natural",
    grade: "G5",
    tier: "commercial",
    altitudeMin: 1400,
    altitudeMax: 2000,
    notes: { en: "Cocoa, Earthy, Spice, Full body" },
    description: { en: "Earthy and full-bodied with an intense aroma. A dependable base for commercial blends." },
    images: [PHOTOS.dryingBedsBlue],
    sortOrder: 9,
  }),
];

const posts: Omit<Post, "id" | "createdAt" | "updatedAt">[] = [
  {
    slug: "world-of-coffee-dubai-2023",
    kind: "exhibition",
    title: { en: "World of Coffee, Dubai", ar: "معرض عالم القهوة، دبي", zh: "迪拜世界咖啡展", am: "የዓለም ቡና ኤግዚቢሽን፣ ዱባይ" },
    excerpt: {
      en: "Three days presenting Yirgacheffe, Sidama and Harar to buyers and roasters from across the Middle East.",
    },
    body: {
      en: "From 11 to 13 January 2023 we showcased Ethiopian coffee at one of the Middle East's most vibrant coffee exhibitions. We presented Ethiopia's finest varieties, including Yirgacheffe, Sidama and Harar, to global buyers and industry leaders, and brewed samples at our stand throughout the show.",
    },
    location: "Dubai, UAE",
    eventDate: "2023-01-11",
    cover: PHOTOS.dubai,
    gallery: [],
    published: true,
  },
  {
    slug: "ethiopian-coffee-exhibition-london-2022",
    kind: "exhibition",
    title: { en: "Ethiopian Coffee Exhibition, London", ar: "معرض القهوة الإثيوبية، لندن", zh: "伦敦埃塞俄比亚咖啡展", am: "የኢትዮጵያ ቡና ኤግዚቢሽን፣ ለንደን" },
    excerpt: { en: "Part of the first-ever Ethiopian coffee exhibition in London, with the Ethiopian Embassy." },
    body: {
      en: "On 17 December 2022 we were honoured to take part in the first-ever Ethiopian Coffee Exhibition in London, organised in partnership with the Ethiopian Embassy and Ethiocoffee — showcasing the heritage and quality of Ethiopian coffee to UK buyers.",
    },
    location: "London, UK",
    eventDate: "2022-12-17",
    cover: PHOTOS.london,
    gallery: [],
    published: true,
  },
];

const team: Omit<TeamMember, "id" | "createdAt">[] = [
  {
    name: "Esete Barega",
    role: { en: "Founder & Owner", ar: "المؤسسة والمالكة", zh: "创始人兼所有人", am: "መሥራች እና ባለቤት" },
    bio: {
      en: "The company takes its name from ‘Eset’, which means ‘value’ in Amharic. Coffee was Esete’s family livelihood on a smaller scale; her dream is to make it better and bigger — through quality, reliable partnerships with traders and farmers, and empowering women coffee-farming families.",
    },
    markets: null,
    email: null,
    phone: null,
    photo: PHOTOS.founderPicking,
    published: true,
    sortOrder: 1,
  },
  {
    name: "Tewodros Barega",
    role: { en: "Export Manager", ar: "مدير التصدير", zh: "出口经理", am: "የኤክስፖርት ሥራ አስኪያጅ" },
    bio: {
      en: "Calm, direct and practical, with long international trade experience. He manages the full supply chain — farm, processing, storage, logistics and export — so every shipment runs smoothly on the ground.",
    },
    markets: null,
    email: null,
    phone: null,
    photo: null,
    published: true,
    sortOrder: 2,
  },
  {
    name: "Etsub Dawit",
    role: { en: "Marketing & Events Manager", ar: "مديرة التسويق والفعاليات", zh: "市场与活动经理", am: "የማርኬቲንግ እና ዝግጅቶች ሥራ አስኪያጅ" },
    bio: {
      en: "Passionate about coffee’s intricate flavours and a trained barista, Etsub brews samples on her V60 and looks after our buyers at exhibitions.",
    },
    markets: null,
    email: null,
    phone: null,
    photo: null, // the old site's photo link is dead (Cloudinary 404); add a new one in the admin
    published: true,
    sortOrder: 3,
  },
];

const settings: Record<string, unknown> = {
  contact: {
    email: "esetecoffee@gmail.com",
    phone: "+251906626262",
    whatsapp: "+251906626262",
    offices: [
      { city: "Addis Ababa", country: "Ethiopia", address: "" },
      { city: "Dubai", country: "United Arab Emirates", address: "" },
    ],
    calendly: "",
  },
  social: {
    facebook: "https://www.facebook.com/esetcoffeeroasting/",
    instagram: "https://www.instagram.com/esetcoffee",
    youtube: "https://youtube.com/@esetecoffee",
    tiktok: "https://www.tiktok.com/@__eset_coffe__",
  },
  // Only figures the company can stand behind. Edit in Admin → Settings.
  facts: {
    tradingSince: 2004,
    coffeeSince: 2020,
    farmHectares: 150,
    farmAltitude: "1,500–1,700 m",
    markets: "Middle East, China, UK, USA",
  },
};

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const ds = new DataSource({
    type: "postgres",
    driver: pg,
    url,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
    entities: [CategoryEntity, FeedbackEntity, OriginEntity, CoffeeEntity, PostEntity, TeamMemberEntity, InquiryEntity, SettingEntity],
    synchronize: process.env.DB_SYNCHRONIZE !== "false",
  });
  await ds.initialize();

  const originRepo = ds.getRepository<Origin>("Origin");
  const coffeeRepo = ds.getRepository<Coffee>("Coffee");
  const postRepo = ds.getRepository<Post>("Post");
  const teamRepo = ds.getRepository<TeamMember>("TeamMember");
  const settingRepo = ds.getRepository<Setting>("Setting");

  const ids = new Map<string, string>();
  for (const o of origins) {
    const existing = await originRepo.findOneBy({ slug: o.slug });
    if (existing && !force) {
      // Fill fields that are still empty (e.g. columns added later) without
      // touching anything someone has edited in the admin.
      const isEmpty = (v: unknown) =>
        v == null || (Array.isArray(v) && v.length === 0) || (typeof v === "object" && Object.keys(v as object).length === 0);
      const patch = Object.fromEntries(
        Object.entries(o).filter(([k, v]) => isEmpty((existing as unknown as Record<string, unknown>)[k]) && !isEmpty(v)),
      );
      if (Object.keys(patch).length) await originRepo.update(existing.id, patch);
      ids.set(o.slug, existing.id);
    } else if (existing) {
      await originRepo.update(existing.id, o);
      ids.set(o.slug, existing.id);
    } else ids.set(o.slug, (await originRepo.save(originRepo.create(o))).id);
  }

  for (const { originSlug, ...c } of coffees) {
    const row = { ...c, originId: ids.get(originSlug) ?? null };
    const existing = await coffeeRepo.findOneBy({ slug: c.slug });
    if (!existing) await coffeeRepo.save(coffeeRepo.create(row));
    else if (force) await coffeeRepo.update(existing.id, row);
  }

  for (const p of posts) {
    const existing = await postRepo.findOneBy({ slug: p.slug });
    if (!existing) await postRepo.save(postRepo.create(p));
    else if (force) await postRepo.update(existing.id, p);
  }

  for (const m of team) {
    const existing = await teamRepo.findOneBy({ name: m.name });
    if (!existing) await teamRepo.save(teamRepo.create(m));
    else if (force) await teamRepo.update(existing.id, m);
  }

  for (const [key, value] of Object.entries(settings)) {
    const existing = await settingRepo.findOneBy({ key });
    if (!existing || force) await settingRepo.save({ key, value });
  }

  console.log(
    `Seeded ${origins.length} origins, ${coffees.length} coffees, ${posts.length} posts, ${team.length} team members, ${Object.keys(settings).length} settings${force ? " (forced)" : ""}.`,
  );
  await ds.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

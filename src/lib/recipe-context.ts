const restriction =
  /\b(?:tanpa|(?:jangan|tidak boleh|tidak) (?:pakai|gunakan|tambahkan)|hindari|bebas dari|(?:tidak alergi|alergi)(?:\s+(?:terhadap|pada))?|pantangan)\b/u;
const clauseSeparator = /(?<!\d)[,.]|[,.](?!\d)|[;\n!?]+/u;
const allergenGroups = [
  ["kedelai", "soy", "tempe", "tahu", "tofu", "kecap", "tauco", "edamame", "miso"],
  ["susu", "susu sapi", "keju", "mentega", "yogurt", "yoghurt", "whey", "krim susu"],
  ["gandum", "gluten", "terigu", "tepung terigu", "roti", "mi", "mie", "pasta"],
  ["telur", "telor", "mayones", "mayonnaise"],
  ["udang", "terasi", "ebi", "rebon"],
  ["tiram", "saus tiram"],
  ["kacang tanah", "peanut", "selai kacang"],
];

const units = new Map([
  ..."butir buah biji pcs siung batang lembar potong iris tangkai papan bungkus genggam gelas cangkir cup ikat kuntum mangkuk ekor kaleng sachet saset jumput"
    .split(" ")
    .map((unit) => [unit, unit] as const),
  ["g", "g"],
  ["gr", "g"],
  ["gram", "g"],
  ["kg", "kg"],
  ["kilogram", "kg"],
  ["ons", "ons"],
  ["ml", "ml"],
  ["mililiter", "ml"],
  ["l", "l"],
  ["liter", "l"],
  ["sdm", "sdm"],
  ["sendok makan", "sdm"],
  ["sdt", "sdt"],
  ["sendok teh", "sdt"],
]);
const unitPattern = [...units.keys()].sort((a, b) => b.length - a.length).join("|");
const numberPattern = "(?:\\d+(?:[.,/]\\d+)?|setengah)";
const countUnits = new Set([
  "butir",
  "buah",
  "biji",
  "pcs",
  "siung",
  "batang",
  "lembar",
  "potong",
  "papan",
  "bungkus",
  "ekor",
]);
const genericCountUnits = new Set(["butir", "buah", "biji", "pcs"]);
const metricUnits = new Map([
  ["g", { base: "g", factor: 1 }],
  ["kg", { base: "g", factor: 1000 }],
  ["ons", { base: "g", factor: 100 }],
  ["ml", { base: "ml", factor: 1 }],
  ["l", { base: "ml", factor: 1000 }],
]);

export function words(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function includesWords(text: string, name: string) {
  return ` ${text} `.includes(` ${name} `);
}

const unsafeIngredient =
  /\b(?:basi|busuk|berjamur|berlendir|kedaluwarsa|kadaluwarsa|kadaluarsa|jamur liar|pemutih pakaian)\b/u;

export function hasUnsafeFood(input: string) {
  return input.split(clauseSeparator).some((text) => {
    const condition = words(text).replace(
      /\b(?:tidak|belum|nggak|bukan)\s+(?:basi|busuk|berjamur|berlendir|kedaluwarsa|kadaluwarsa|kadaluarsa)\b/gu,
      "",
    );
    return (
      unsafeIngredient.test(condition) ||
      (/\b(?:suhu ruang(?:an)?|di meja|di luar kulkas|tanpa pendingin|tanpa kulkas)\b/u.test(
        condition,
      ) &&
        /\b(?:semalam(?:an)?|seharian|(?:[3-9]|[1-9]\d+) jam)\b/u.test(condition) &&
        /\b(?:nasi|sisa|ayam|daging|ikan|udang|telur|susu|seafood)\b/u.test(condition))
    );
  });
}

export function readRecipeContext(input: string) {
  const available: string[] = [];
  const excluded: string[] = [];
  for (const clause of input.normalize("NFKC").toLowerCase().split(clauseSeparator)) {
    const match = restriction.exec(clause);
    if (!match) {
      available.push(clause.trim());
      continue;
    }
    available.push(clause.slice(0, match.index).trim());
    if (match[0].startsWith("tidak alergi")) continue;
    const terms = words(clause.slice(match.index + match[0].length));
    excluded.push(...terms.split(/\s+(?:dan|atau)\s+/u).filter(Boolean));
    const isAllergy = match[0].startsWith("alergi");
    for (const group of allergenGroups) {
      if (
        includesWords(terms, group[0]) ||
        (isAllergy && group.some((name) => includesWords(terms, name)))
      ) {
        excluded.push(...group);
      }
    }
  }
  const implicitWater =
    !available.some((clause) =>
      includesWords(words(clause).replace(/\bair fryer\b/gu, ""), "air"),
    ) && !usesExcludedIngredient("air", excluded);
  return { available, excluded, implicitWater };
}

export function isPlainWater(name: string) {
  return /^air(?: bersih| minum| matang| mineral)?$/u.test(words(name));
}

export function usesExcludedIngredient(ingredient: string, excluded: string[]) {
  const name = words(ingredient);
  return excluded.some((term) => includesWords(term, name) || includesWords(name, term));
}

const commonIngredients = [
  "air",
  "air kelapa",
  "air jeruk",
  "air lemon",
  "air asam",
  "air soda",
  "minyak",
  "garam",
  "gula",
  "lada",
  "merica",
  "kaldu",
  "tepung",
  "santan",
  "saus",
  "kecap",
  "saus tiram",
  "saus tomat",
  "bawang",
  "bawang putih",
  "bawang merah",
  "bawang bombai",
  "cabai",
  "jahe",
  "kunyit",
  "cuka",
  "mentega",
  "margarin",
  "susu",
  "keju",
  "telur",
  "tomat",
  "terasi",
  "kacang tanah",
];

export function hasUndeclaredIngredient(
  step: string,
  ingredients: string[],
  excluded: string[],
  implicitWater: boolean,
) {
  const positive = readRecipeContext(step).available.join(" ");
  const instruction = words(positive).replace(/\b(?:air fryer|air dari|air yang keluar)\b/gu, "");
  return (
    excluded.some((name) => includesWords(instruction, name)) ||
    commonIngredients.some(
      (name) =>
        (name !== "air" || !implicitWater) &&
        includesWords(instruction, name) &&
        !ingredients.some((ingredient) => includesWords(ingredient, name)),
    )
  );
}

export function recipeUnit(unit: string) {
  return units.get(words(unit));
}

export function fitsStock(name: string, amount: number, unit: string, available: string[]) {
  const plainWater = isPlainWater(name);
  const ingredient = plainWater ? "air" : words(name);
  const stockClauses = plainWater
    ? available.map((clause) => clause.replace(/\bair (?:bersih|minum|matang|mineral)\b/gu, "air"))
    : available;
  const clauses = stockClauses.filter((clause) => includesWords(words(clause), ingredient));
  if (!clauses.length) return false;

  const ingredientPattern = ingredient.split(" ").map(RegExp.escape).join("[\\s-]+");
  const before = new RegExp(
    `(?:^|[^\\p{L}\\p{N}])(${numberPattern})\\s*(?:(${unitPattern})\\s+)?${ingredientPattern}(?![\\p{L}\\p{N}])`,
    "u",
  );
  const after = new RegExp(
    `(?:^|[^\\p{L}\\p{N}])${ingredientPattern}\\s+(${numberPattern})(?:\\s*(${unitPattern})(?![\\p{L}\\p{N}]))?(?![\\p{L}\\p{N}])`,
    "u",
  );
  return clauses.every((clause) => {
    const match = before.exec(clause) ?? after.exec(clause);
    if (!match) return true;
    const [, quantity, stockUnit] = match;
    const grouped = /^[1-9]\d{0,2}(?:\.\d{3})+$/u.test(quantity);
    const [numerator, denominator = "1"] = (
      grouped ? quantity.replaceAll(".", "") : quantity.replace(",", ".")
    ).split("/");
    const stock = quantity === "setengah" ? 0.5 : Number(numerator) / Number(denominator);
    if (!Number.isFinite(stock)) return false;
    if (!stockUnit) return countUnits.has(unit) && amount <= stock;

    const normalizedStockUnit = units.get(stockUnit);
    if (
      normalizedStockUnit === unit ||
      (genericCountUnits.has(normalizedStockUnit ?? "") && genericCountUnits.has(unit))
    )
      return amount <= stock;
    const stockMetric = metricUnits.get(normalizedStockUnit ?? "");
    const usedMetric = metricUnits.get(unit);
    return (
      !!stockMetric &&
      !!usedMetric &&
      stockMetric.base === usedMetric.base &&
      amount * usedMetric.factor <= stock * stockMetric.factor
    );
  });
}

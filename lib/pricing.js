/* ============================================================
   TubeCron — Country based pricing formula (100% single source)
   Pakistan  : PKR 1,000 / month
   India     : INR   500 / month
   Everyone  : USD    10 / month  (USA, UK, Gulf, Europe, ...)
   ============================================================ */

export const COUNTRIES = [
  { code: "PK", name: "Pakistan", flag: "🇵🇰" },
  { code: "IN", name: "India", flag: "🇮🇳" },
  { code: "US", name: "United States", flag: "🇺🇸" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "CA", name: "Canada", flag: "🇨🇦" },
  { code: "AU", name: "Australia", flag: "🇦🇺" },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪" },
  { code: "SA", name: "Saudi Arabia", flag: "🇸🇦" },
  { code: "QA", name: "Qatar", flag: "🇶🇦" },
  { code: "KW", name: "Kuwait", flag: "🇰🇼" },
  { code: "OM", name: "Oman", flag: "🇴🇲" },
  { code: "BH", name: "Bahrain", flag: "🇧🇭" },
  { code: "TR", name: "Turkey", flag: "🇹🇷" },
  { code: "DE", name: "Germany", flag: "🇩🇪" },
  { code: "FR", name: "France", flag: "🇫🇷" },
  { code: "IT", name: "Italy", flag: "🇮🇹" },
  { code: "ES", name: "Spain", flag: "🇪🇸" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱" },
  { code: "PT", name: "Portugal", flag: "🇵🇹" },
  { code: "SE", name: "Sweden", flag: "🇸🇪" },
  { code: "NO", name: "Norway", flag: "🇳🇴" },
  { code: "DK", name: "Denmark", flag: "🇩🇰" },
  { code: "FI", name: "Finland", flag: "🇫🇮" },
  { code: "IE", name: "Ireland", flag: "🇮🇪" },
  { code: "CH", name: "Switzerland", flag: "🇨🇭" },
  { code: "AT", name: "Austria", flag: "🇦🇹" },
  { code: "BE", name: "Belgium", flag: "🇧🇪" },
  { code: "PL", name: "Poland", flag: "🇵🇱" },
  { code: "RO", name: "Romania", flag: "🇷🇴" },
  { code: "UA", name: "Ukraine", flag: "🇺🇦" },
  { code: "RU", name: "Russia", flag: "🇷🇺" },
  { code: "CN", name: "China", flag: "🇨🇳" },
  { code: "JP", name: "Japan", flag: "🇯🇵" },
  { code: "KR", name: "South Korea", flag: "🇰🇷" },
  { code: "SG", name: "Singapore", flag: "🇸🇬" },
  { code: "MY", name: "Malaysia", flag: "🇲🇾" },
  { code: "ID", name: "Indonesia", flag: "🇮🇩" },
  { code: "PH", name: "Philippines", flag: "🇵🇭" },
  { code: "TH", name: "Thailand", flag: "🇹🇭" },
  { code: "VN", name: "Vietnam", flag: "🇻🇳" },
  { code: "BD", name: "Bangladesh", flag: "🇧🇩" },
  { code: "LK", name: "Sri Lanka", flag: "🇱🇰" },
  { code: "NP", name: "Nepal", flag: "🇳🇵" },
  { code: "AF", name: "Afghanistan", flag: "🇦🇫" },
  { code: "IR", name: "Iran", flag: "🇮🇷" },
  { code: "IQ", name: "Iraq", flag: "🇮🇶" },
  { code: "JO", name: "Jordan", flag: "🇯🇴" },
  { code: "LB", name: "Lebanon", flag: "🇱🇧" },
  { code: "EG", name: "Egypt", flag: "🇪🇬" },
  { code: "NG", name: "Nigeria", flag: "🇳🇬" },
  { code: "KE", name: "Kenya", flag: "🇰🇪" },
  { code: "ZA", name: "South Africa", flag: "🇿🇦" },
  { code: "BR", name: "Brazil", flag: "🇧🇷" },
  { code: "AR", name: "Argentina", flag: "🇦🇷" },
  { code: "MX", name: "Mexico", flag: "🇲🇽" },
  { code: "CO", name: "Colombia", flag: "🇨🇴" },
  { code: "CL", name: "Chile", flag: "🇨🇱" },
  { code: "NZ", name: "New Zealand", flag: "🇳🇿" },
  { code: "IL", name: "Israel", flag: "🇮🇱" },
  { code: "KZ", name: "Kazakhstan", flag: "🇰🇿" },
  { code: "AZ", name: "Azerbaijan", flag: "🇦🇿" },
  { code: "GE", name: "Georgia", flag: "🇬🇪" },
  { code: "MY2", name: "Brunei", flag: "🇧🇳" },
];

/** The pricing formula — har jagah isi ko use karna hai */
export function priceFor(countryCode) {
  const code = (countryCode || "").toUpperCase();
  if (code === "PK") {
    return {
      country: "PK",
      currency: "PKR",
      symbol: "₨",
      amount: 1000,
      display: "₨1,000",
      per: "/month",
      note: "Pakistan ke liye special price",
    };
  }
  if (code === "IN") {
    return {
      country: "IN",
      currency: "INR",
      symbol: "₹",
      amount: 500,
      display: "₹500",
      per: "/month",
      note: "India ke liye special price",
    };
  }
  return {
    country: code || "INTL",
    currency: "USD",
    symbol: "$",
    amount: 10,
    display: "$10",
    per: "/month",
    note: "International price (USA, UK, Gulf, Europe & all others)",
  };
}

export function countryName(code) {
  const c = COUNTRIES.find((x) => x.code === code);
  return c ? c.name : code || "International";
}

export function countryFlag(code) {
  const c = COUNTRIES.find((x) => x.code === code);
  return c ? c.flag : "🌍";
}

export function detectCountryCode() {
  try {
    const loc = navigator.language || "en-US";
    const parts = loc.split("-");
    if (parts.length === 2) return parts[1].toUpperCase();
    return "US";
  } catch {
    return "US";
  }
}

/** All pricing boxes — landing page grid */
export function allPricingBoxes() {
  return [
    { ...priceFor("PK"), title: "Pakistan", highlight: true },
    { ...priceFor("IN"), title: "India", highlight: true },
    { ...priceFor("US"), title: "USA / UK / World", highlight: true },
  ];
}

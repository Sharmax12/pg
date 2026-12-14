// Shared Delhi locality and campus search vocabulary for the Habirove website.
export const delhiAreas = [
  { region: "West", places: ["Dwarka", "Kakrola", "Janakpuri", "Rajouri Garden", "Uttam Nagar", "Jaffarpur"] },
  { region: "North", places: ["North Campus", "Vijay Nagar", "Kamla Nagar", "Mukherjee Nagar", "GTB Nagar", "Model Town"] },
  { region: "South", places: ["South Campus", "Satya Niketan", "Hauz Khas", "Munirka", "Saket", "Malviya Nagar"] },
  { region: "East", places: ["Laxmi Nagar", "Preet Vihar", "Geeta Colony", "Mayur Vihar", "Shahdara", "Karkardooma"] },
  { region: "Central", places: ["Karol Bagh", "Rajinder Nagar", "Patel Nagar", "Rajendra Place", "Shadipur"] },
  { region: "North West", places: ["Rohini", "Shahbad Daulatpur", "Pitampura", "Shalimar Bagh", "Bawana"] },
  { region: "South East", places: ["Jamia Nagar", "Okhla", "Jasola", "Kalkaji", "Lajpat Nagar", "Govindpuri"] },
];

export const delhiCityNames = [
  "Delhi", "New Delhi", "North Delhi", "South Delhi", "East Delhi", "West Delhi",
  "Central Delhi", "North West Delhi", "North East Delhi", "South West Delhi",
  "South East Delhi", "Shahdara",
];

export const campuses = [
  { name: "NSUT Dwarka", keys: ["nsut", "nsit", "nsut main", "nsut main campus"], areas: ["Dwarka", "Kakrola", "NSUT Dwarka"] },
  { name: "NSUT East", keys: ["nsut east campus"], areas: ["Geeta Colony", "Geeta Colony Campus", "NSUT East"] },
  { name: "NSUT West", keys: ["nsut west campus"], areas: ["Jaffarpur", "NSUT West"] },
  { name: "DU North", keys: ["du north campus", "north campus"], areas: ["North Campus", "Vijay Nagar", "Kamla Nagar", "GTB Nagar", "Maurice Nagar"] },
  { name: "DU South", keys: ["du south campus", "south campus"], areas: ["South Campus", "Satya Niketan", "Dhaula Kuan", "Benito Juarez"] },
  { name: "DTU", keys: ["delhi technological university", "dce"], areas: ["DTU", "Shahbad Daulatpur", "Bawana Road", "Rohini"] },
  { name: "IIT Delhi", keys: ["iitd"], areas: ["IIT Delhi", "Hauz Khas", "Jia Sarai", "Katwaria Sarai"] },
  { name: "JNU", keys: ["jawaharlal nehru university"], areas: ["JNU", "Munirka", "Ber Sarai", "Vasant Kunj"] },
  { name: "Jamia", keys: ["jmi", "jamia millia islamia"], areas: ["Jamia Nagar", "Jamia Millia", "Okhla", "Batla House"] },
  { name: "IPU Dwarka", keys: ["ggsipu", "ipu", "guru gobind singh indraprastha university"], areas: ["GGSIPU", "Dwarka Sector 16", "Sector 16C", "Kakrola"] },
];

const synonyms = [
  ["Mukherjee Nagar", "Mukherji Nagar", "Mukherjee Ngr"],
  ["Laxmi Nagar", "Lakshmi Nagar"],
  ["Geeta Colony", "Gita Colony"],
  ["GTB Nagar", "Guru Tegh Bahadur Nagar"],
  ["Rajinder Nagar", "Rajendra Nagar"],
  ["Jaffarpur", "Jafarpur"],
  ["Pitampura", "Pitam Pura"],
  ["Satya Niketan", "Satya Nikethan"],
];

export const localitySuggestions = [
  ...new Set([...delhiAreas.flatMap(({ places }) => places), ...campuses.map(({ name }) => name)]),
];

export function termsFor(value) {
  const clean = String(value ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  if (!clean) return [];
  const same = (key) => key.toLowerCase() === clean.toLowerCase();
  const campus = campuses.find((item) => same(item.name) || item.keys.some(same));
  const terms = campus?.areas ?? synonyms.find((group) => group.some(same)) ?? [clean];
  return [...new Set(terms)];
}

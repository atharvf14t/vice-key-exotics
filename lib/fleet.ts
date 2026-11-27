export type CarId = "aventador" | "ferrari" | "cullinan" | "mclaren";

export type Car = {
  id: CarId;
  make: string;
  model: string;
  spot: string;
  color: string;
  accent: string;
  day: number;
  deposit: number;
  seats: number;
  hp: number;
  zeroSixty: string;
  doors: string;
};

export const cars: Car[] = [
  {
    id: "aventador",
    make: "Lamborghini",
    model: "Aventador S",
    spot: "Ocean Drive · South Beach",
    color: "Verde Mantis",
    accent: "#9be22d",
    day: 1290,
    deposit: 5000,
    seats: 2,
    hp: 730,
    zeroSixty: "2.9 s",
    doors: "Scissor doors",
  },
  {
    id: "ferrari",
    make: "Ferrari",
    model: "296 GTB",
    spot: "Rickenbacker Causeway",
    color: "Rosso Corsa",
    accent: "#ff3b30",
    day: 1190,
    deposit: 5000,
    seats: 2,
    hp: 819,
    zeroSixty: "2.9 s",
    doors: "Hybrid V6",
  },
  {
    id: "cullinan",
    make: "Rolls-Royce",
    model: "Cullinan",
    spot: "Star Island",
    color: "Arctic White",
    accent: "#e9e2d4",
    day: 990,
    deposit: 3500,
    seats: 4,
    hp: 563,
    zeroSixty: "4.8 s",
    doors: "Coach doors",
  },
  {
    id: "mclaren",
    make: "McLaren",
    model: "750S",
    spot: "Miami Beach rooftop",
    color: "Papaya",
    accent: "#ff8a1f",
    day: 1150,
    deposit: 5000,
    seats: 2,
    hp: 740,
    zeroSixty: "2.7 s",
    doors: "Dihedral doors",
  },
];

export const getCar = (id: CarId) => cars.find((c) => c.id === id)!;

export const spinFrames: Record<CarId, number> = {
  aventador: 96,
  ferrari: 96,
  cullinan: 96,
  mclaren: 96,
};

export const durations = [
  { id: "4h", label: "4 hours", days: 0, mult: 0.6, miles: 50 },
  { id: "1d", label: "1 day", days: 1, mult: 1, miles: 100 },
  { id: "3d", label: "3 days", days: 3, mult: 3 * 0.92, miles: 300 },
  { id: "7d", label: "1 week", days: 7, mult: 7 * 0.82, miles: 700 },
];

export const deliveries = [
  { id: "hotel", label: "Hotel / condo", fee: 0, note: "Free in Miami Beach, Brickell, Downtown" },
  { id: "mia", label: "MIA arrivals", fee: 150, note: "Waiting curbside when you land" },
  { id: "pickup", label: "Pick up", fee: 0, note: "Our Wynwood showroom" },
];

export const addons = [
  { id: "chauffeur", label: "Chauffeur", fee: 85, per: "hr", hours: true },
  { id: "photo", label: "1-hr photoshoot", fee: 250, per: "flat", hours: false },
  { id: "decor", label: "Birthday / proposal setup", fee: 150, per: "flat", hours: false },
];

export const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

export function quote(car: CarId, dur: string, del: string, extras: string[], chauffeurHours = 4) {
  const c = getCar(car);
  const d = durations.find((x) => x.id === dur)!;
  const rent = c.day * d.mult;
  const delivery = deliveries.find((x) => x.id === del)!.fee;
  const extrasTotal = addons
    .filter((a) => extras.includes(a.id))
    .reduce((sum, a) => sum + (a.hours ? a.fee * chauffeurHours : a.fee), 0);
  const tax = (rent + extrasTotal) * 0.07;
  return {
    rent,
    delivery,
    extras: extrasTotal,
    tax,
    total: rent + delivery + extrasTotal + tax,
    deposit: c.deposit,
    miles: d.miles,
    perDay: d.days ? rent / d.days : rent,
  };
}

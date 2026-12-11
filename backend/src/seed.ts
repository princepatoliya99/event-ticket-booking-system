// Seed: node dist/seed.js  (run after `npm run build`, with MONGODB_URI set)
// Creates 1 admin + 10 sample future events. Safe to re-run: uses upsert by eventCode.
import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User } from "./models/User";
import { Event } from "./models/Event";

const CATEGORIES = ["concert", "conference", "sports", "theatre"] as const;
const SAMPLE: Array<{ eventCode: string; name: string; venue: string; category: typeof CATEGORIES[number]; ticketPrice: number; seatsAvailable: number; days: number }> = [
  { eventCode: "EVT-001", name: "Rock Night Live", venue: "City Arena, Ahmedabad", category: "concert", ticketPrice: 499, seatsAvailable: 120, days: 5 },
  { eventCode: "EVT-002", name: "Jazz Under the Stars", venue: "Riverfront Stage, Ahmedabad", category: "concert", ticketPrice: 799, seatsAvailable: 80, days: 12 },
  { eventCode: "EVT-003", name: "Tech Summit 2026", venue: "Convention Centre, Bengaluru", category: "conference", ticketPrice: 999, seatsAvailable: 300, days: 9 },
  { eventCode: "EVT-004", name: "AI & Data Conference", venue: "Expo Hall, Hyderabad", category: "conference", ticketPrice: 1499, seatsAvailable: 200, days: 18 },
  { eventCode: "EVT-005", name: "City Derby — Football Final", venue: "Sports Complex, Mumbai", category: "sports", ticketPrice: 299, seatsAvailable: 500, days: 3 },
  { eventCode: "EVT-006", name: "Marathon Morning Run", venue: "Lakefront, Pune", category: "sports", ticketPrice: 199, seatsAvailable: 1000, days: 7 },
  { eventCode: "EVT-007", name: "Shakespeare in the Park", venue: "Town Hall, Pune", category: "theatre", ticketPrice: 349, seatsAvailable: 150, days: 6 },
  { eventCode: "EVT-008", name: "Bollywood Musical Night", venue: "Grand Theatre, Mumbai", category: "theatre", ticketPrice: 899, seatsAvailable: 0, days: 11 },
  { eventCode: "EVT-009", name: "Indie Music Fest", venue: "Open Grounds, Bengaluru", category: "concert", ticketPrice: 599, seatsAvailable: 4, days: 15 },
  { eventCode: "EVT-010", name: "Startup Founders Meetup", venue: "Innovation Hub, Ahmedabad", category: "conference", ticketPrice: 0, seatsAvailable: 60, days: 4 },
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set MONGODB_URI in .env before seeding.");
  await mongoose.connect(uri);
  const hash = await bcrypt.hash("Admin123", 10);
  await User.updateOne({ email: "admin@tickethub.com" }, { name: "Admin", email: "admin@tickethub.com", password: hash, role: "admin" }, { upsert: true });
  for (const s of SAMPLE) {
    await Event.updateOne({ eventCode: s.eventCode }, { ...s, dateTime: new Date(Date.now() + s.days * 86400000) }, { upsert: true });
  }
  console.log("Seeded admin admin@tickethub.com / Admin123 and 10 events.");
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });

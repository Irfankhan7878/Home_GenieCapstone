import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".dev.vars" });
dotenv.config({ path: ".env" });

const sql = neon(process.env.DATABASE_URL);

async function seed() {
  const existing = await sql`SELECT COUNT(*)::int as count FROM services`;
  if (existing[0].count > 0) {
    console.log(`Services already seeded. Count: ${existing[0].count}`);
    return;
  }

  const catalog = [
    {
      title: "Residential Electrical Repair & Wiring",
      category: "electrician",
      description: "Switchboard installation, short circuit diagnosis, appliance wiring, and general electrical maintenance.",
      basePrice: 299,
      durationMinutes: 60,
      iconUrl: "https://cdn-icons-png.flaticon.com/512/2933/2933804.png",
    },
    {
      title: "Ceiling Fan & Light Fixture Installation",
      category: "electrician",
      description: "Quick setup and mounting of designer lights, chandeliers, and high-speed ceiling fans.",
      basePrice: 199,
      durationMinutes: 45,
      iconUrl: "https://cdn-icons-png.flaticon.com/512/2933/2933804.png",
    },
    {
      title: "Plumbing Leakage & Pipe Repair",
      category: "plumber",
      description: "Fix dripping faucets, water tank overflows, hidden pipe leaks, and drainage blocks.",
      basePrice: 249,
      durationMinutes: 60,
      iconUrl: "https://cdn-icons-png.flaticon.com/512/963/963883.png",
    },
    {
      title: "Bathroom & Kitchen Fittings Installation",
      category: "plumber",
      description: "Installation of showers, washbasins, taps, western commodes, and kitchen sinks.",
      basePrice: 349,
      durationMinutes: 90,
      iconUrl: "https://cdn-icons-png.flaticon.com/512/963/963883.png",
    },
    {
      title: "Custom Furniture Repair & Carpentry",
      category: "carpenter",
      description: "Door lock repair, wooden hinge alignment, bed frame fixing, and modular wardrobe adjustment.",
      basePrice: 399,
      durationMinutes: 90,
      iconUrl: "https://cdn-icons-png.flaticon.com/512/3076/3076993.png",
    },
    {
      title: "Deep Home Cleaning & Disinfection",
      category: "cleaner",
      description: "Thorough vacuuming, floor scrubbing, kitchen chimney degreasing, and bathroom descaling.",
      basePrice: 999,
      durationMinutes: 180,
      iconUrl: "https://cdn-icons-png.flaticon.com/512/2954/2954893.png",
    },
    {
      title: "Interior Wall Painting & Touch-up",
      category: "painter",
      description: "High-quality wall painting, waterproof putty application, and stain touch-ups.",
      basePrice: 799,
      durationMinutes: 120,
      iconUrl: "https://cdn-icons-png.flaticon.com/512/1066/1066371.png",
    },
    {
      title: "Lawn Mowing & Garden Maintenance",
      category: "gardener",
      description: "Pruning shrubs, weed removal, lawn edging, organic fertilizing, and hedge shaping.",
      basePrice: 499,
      durationMinutes: 90,
      iconUrl: "https://cdn-icons-png.flaticon.com/512/1518/1518965.png",
    },
  ];

  for (const item of catalog) {
    await sql`
      INSERT INTO services (title, category, description, base_price, duration_minutes, icon_url)
      VALUES (${item.title}, ${item.category}, ${item.description}, ${item.basePrice}, ${item.durationMinutes}, ${item.iconUrl})
    `;
  }

  console.log("✅ Seeded 8 cooperative marketplace services successfully!");
}

seed().catch(console.error);

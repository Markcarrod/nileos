import fs from "node:fs";
import path from "node:path";
import { query, getPool } from "../src/lib/db";
import { hashPassword } from "../src/lib/security";
import { DEFAULT_WIGS } from "../src/lib/data";

async function main() {
  const schemaPath = path.join(process.cwd(), "db", "schema.sql");
  const schemaSql = fs.readFileSync(schemaPath, "utf8");

  console.log("Applying database schema...");
  await query(schemaSql);

  console.log("Seeding campaign settings...");
  await query(
    `
    INSERT INTO campaign_settings (id, title, banner_text, open_at, close_at, is_paused)
    VALUES (
      1,
      'Creator Collaboration & Wig Seeding Campaign',
      'Nile & Quill Beauty · Creator Collaboration & Wig Seeding',
      NOW() - INTERVAL '1 day',
      NOW() + INTERVAL '90 days',
      FALSE
    )
    ON CONFLICT (id) DO NOTHING
    `
  );

  console.log(`Seeding ${DEFAULT_WIGS.length} collection wigs...`);
  for (const wig of DEFAULT_WIGS) {
    await query(
      `
      INSERT INTO wigs (
        slug, name, description, length, texture, color, price_worth, lace_type,
        image_url, quantity_available, is_active, sort_order
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      ON CONFLICT (slug) DO NOTHING
      `,
      [
        wig.slug,
        wig.name,
        wig.description,
        wig.length,
        wig.texture,
        wig.color,
        wig.price_worth || "$500",
        wig.lace_type,
        wig.image_url,
        wig.quantity_available,
        wig.is_active,
        wig.sort_order,
      ]
    );
  }

  const adminEmail = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD;
  const adminName =
    process.env.ADMIN_SEED_NAME?.trim() || "Nile & Quill Lead Admin";

  if (!adminEmail || !adminPassword) {
    console.warn(
      "Skipping admin user seed: set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in your environment."
    );
  } else {
    console.log(`Seeding initial admin user (${adminEmail})...`);
    await query(
      `
      INSERT INTO admin_users (email, name, password_hash, role, is_active)
      VALUES ($1, $2, $3, 'superadmin', TRUE)
      ON CONFLICT (email) DO NOTHING
      `,
      [adminEmail, adminName, hashPassword(adminPassword)]
    );
  }

  console.log("Database setup & seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await getPool().end();
  });

export async function ensureSchema(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS listings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT DEFAULT 'Stellenangebot',
    location TEXT DEFAULT 'Deutschlandweit',
    employment_type TEXT DEFAULT 'Minijob',
    salary TEXT DEFAULT '',
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`).run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS page_views (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    viewed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`).run();
  try { await db.prepare("ALTER TABLE page_views ADD COLUMN listing_id INTEGER").run(); } catch (e) { /* Spalte existiert bereits. */ }
  await db.prepare(`INSERT INTO listings
    (title, category, location, employment_type, salary, description, status)
    SELECT ?, ?, ?, ?, ?, ?, 'published'
    WHERE NOT EXISTS (SELECT 1 FROM listings)`)
    .bind(
      'Mitarbeiter/in (m/w/d) – Kundenkommunikation & Anzeigenbetreuung',
      'Stellenangebot',
      'Deutschlandweit',
      'Minijob',
      '603 € monatliches Festgehalt',
      '100 % Homeoffice. Aufgaben: schriftliche Kundenanfragen bearbeiten, mit Interessenten und Bewerbern kommunizieren, Stellenanzeigen erstellen, veröffentlichen und pflegen, Online-Inserate betreuen und aktualisieren sowie allgemeine administrative Tätigkeiten. Voraussetzungen: sehr gute Deutschkenntnisse, zuverlässige und selbstständige Arbeitsweise, professionelle schriftliche Kommunikation sowie Computer und Internetzugang. Angeboten werden 100 % Homeoffice, 603 € monatliches Festgehalt auf Minijob-Basis, flexible Arbeitszeiten nach Absprache und eine langfristige Zusammenarbeit.'
    ).run();
}

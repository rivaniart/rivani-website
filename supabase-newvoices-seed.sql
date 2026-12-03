-- ==============================================================================
-- NEW VOICES BY RIVANI — TEMPORARY ARTWORKS SEED
-- Run in Supabase SQL Editor after supabase-migration.sql
-- ==============================================================================

ALTER TABLE public.artworks ADD COLUMN IF NOT EXISTS site_section TEXT DEFAULT 'main';

INSERT INTO public.artworks (
  id, title, canonical_title, artist, category, orientation, medium, support,
  dimensions, height_cm, width_cm, panel_count,
  frame_type, frame_material, frame_colour, frame_finish, mount_liner,
  framed_description, framed_dimensions, price, price_inr, description,
  status, site_section, is_ai_generated, display_order,
  image, primary_image, views, slug, updated_at
) VALUES
(
  101, 'Dresden Geometric Horizon', 'Dresden Geometric Horizon', 'Aarav Deshmukh', 'Abstract', 'Landscape',
  'Acrylic and gouache on canvas', 'canvas', '75 × 100 cm (30 × 39 in)', 75, 100, 1,
  'Slim float frame', 'Ash wood', 'Natural oak', 'Matte', 'None',
  'Natural oak Ash wood Slim float frame', '79 × 104 cm', '₹38,000', 38000,
  'Dresden Geometric Horizon by emerging artist Aarav Deshmukh explores architectural rhythm and warm urban geometry in layered acrylic and gouache on canvas. Presented in a natural oak slim float frame.',
  'published', 'newvoices', false, 1,
  'assets/images/02_Dresden_Geometric_City.png', 'assets/images/02_Dresden_Geometric_City.png',
  '["assets/images/02_Dresden_Geometric_City.png"]'::jsonb, 'dresden-geometric-horizon', NOW()
),
(
  102, 'Midnight Fjord & Tide', 'Midnight Fjord & Tide', 'Meera Krishnan', 'Landscape', 'Landscape',
  'Oil and cold wax on linen', 'linen', '80 × 110 cm (31 × 43 in)', 80, 110, 1,
  'Slim shadow-gap frame', 'Oak', 'Black', 'Matte / ebonized', 'None',
  'Black Oak Slim shadow-gap frame', '85 × 115 cm', '₹44,000', 44000,
  'Midnight Fjord & Tide by Meera Krishnan captures nocturnal coastal stillness through deep indigo oil glazes and cold wax on Belgian linen. Framed in an ebonized matte oak shadow-gap frame.',
  'published', 'newvoices', false, 2,
  'assets/images/03_Norway_Night_Sea.png', 'assets/images/03_Norway_Night_Sea.png',
  '["assets/images/03_Norway_Night_Sea.png"]'::jsonb, 'midnight-fjord-tide', NOW()
),
(
  103, 'Bandra Dusk Study', 'Bandra Dusk Study', 'Kabir Malhotra', 'Figurative', 'Portrait',
  'Oil and charcoal on canvas', 'canvas', '100 × 75 cm (39 × 30 in)', 100, 75, 1,
  'Classic gallery frame', 'Walnut wood', 'Dark brown', 'Satin wood', 'None',
  'Dark brown Walnut wood Classic gallery frame', '106 × 81 cm', '₹42,000', 42000,
  'Bandra Dusk Study by Mumbai-based young artist Kabir Malhotra pairs expressive charcoal linework with warm oil washes on canvas. Presented in a satin walnut gallery frame.',
  'published', 'newvoices', false, 3,
  'assets/images/04_Mumbai_Figurative.png', 'assets/images/04_Mumbai_Figurative.png',
  '["assets/images/04_Mumbai_Figurative.png"]'::jsonb, 'bandra-dusk-study', NOW()
),
(
  104, 'Botanical Table, Singapore', 'Botanical Table, Singapore', 'Zoya Merchant', 'Still Life', 'Portrait',
  'Acrylic and oil pastel on canvas', 'canvas', '90 × 70 cm (35 × 28 in)', 90, 70, 1,
  'Minimalist box frame', 'Birch wood', 'Champagne', 'Brushed satin', 'None',
  'Champagne Birch wood Minimalist box frame', '96 × 76 cm', '₹32,000', 32000,
  'Botanical Table, Singapore by Zoya Merchant brings playful colour blocking and tropical still-life forms together in acrylic and oil pastel. Housed in a brushed champagne birch box frame.',
  'published', 'newvoices', false, 4,
  'assets/images/05_Singapore_Still_Life.png', 'assets/images/05_Singapore_Still_Life.png',
  '["assets/images/05_Singapore_Still_Life.png"]'::jsonb, 'botanical-table-singapore', NOW()
),
(
  105, 'Yellow Birds Over Oslo', 'Yellow Birds Over Oslo', 'Rohan Kulkarni', 'Works on Paper', 'Square',
  'Gouache and ink on cotton paper', 'paper', '60 × 60 cm (24 × 24 in)', 60, 60, 1,
  'Simple gallery frame', 'Teak', 'Medium brown', 'Natural teak', 'Warm ivory liner',
  'Medium brown Teak Simple gallery frame', '72 × 72 cm', '₹26,000', 26000,
  'Yellow Birds Over Oslo by Rohan Kulkarni is a crisp, lyrical gouache and ink work on archival cotton paper. Presented behind museum-grade glass with a warm ivory mount in natural teak.',
  'published', 'newvoices', false, 5,
  'assets/images/08_Oslo_Yellow_Birds.png', 'assets/images/08_Oslo_Yellow_Birds.png',
  '["assets/images/08_Oslo_Yellow_Birds.png"]'::jsonb, 'yellow-birds-over-oslo', NOW()
),
(
  106, 'Monsoon Rhythm, Colaba', 'Monsoon Rhythm, Colaba', 'Ananya Sen', 'Abstract', 'Portrait',
  'Mixed media and textured acrylic on canvas', 'canvas', '110 × 85 cm (43 × 33 in)', 110, 85, 1,
  'Slim float frame', 'Teak', 'Charcoal', 'Matte', 'None',
  'Charcoal Teak Slim float frame', '116 × 91 cm', '₹48,000', 48000,
  'Monsoon Rhythm, Colaba by Ananya Sen channels coastal rain and movement through tactile impasto acrylic and mixed media on canvas. Framed in a matte charcoal teak float frame.',
  'published', 'newvoices', false, 6,
  'assets/images/09_Mumbai_Monsoon.png', 'assets/images/09_Mumbai_Monsoon.png',
  '["assets/images/09_Mumbai_Monsoon.png"]'::jsonb, 'monsoon-rhythm-colaba', NOW()
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  canonical_title = EXCLUDED.canonical_title,
  artist = EXCLUDED.artist,
  category = EXCLUDED.category,
  orientation = EXCLUDED.orientation,
  medium = EXCLUDED.medium,
  support = EXCLUDED.support,
  dimensions = EXCLUDED.dimensions,
  height_cm = EXCLUDED.height_cm,
  width_cm = EXCLUDED.width_cm,
  panel_count = EXCLUDED.panel_count,
  frame_type = EXCLUDED.frame_type,
  frame_material = EXCLUDED.frame_material,
  frame_colour = EXCLUDED.frame_colour,
  frame_finish = EXCLUDED.frame_finish,
  mount_liner = EXCLUDED.mount_liner,
  framed_description = EXCLUDED.framed_description,
  framed_dimensions = EXCLUDED.framed_dimensions,
  price = EXCLUDED.price,
  price_inr = EXCLUDED.price_inr,
  description = EXCLUDED.description,
  status = EXCLUDED.status,
  site_section = EXCLUDED.site_section,
  is_ai_generated = EXCLUDED.is_ai_generated,
  display_order = EXCLUDED.display_order,
  image = EXCLUDED.image,
  primary_image = EXCLUDED.primary_image,
  views = EXCLUDED.views,
  slug = EXCLUDED.slug,
  updated_at = EXCLUDED.updated_at;

SELECT setval(pg_get_serial_sequence('public.artworks', 'id'), COALESCE((SELECT MAX(id) + 1 FROM public.artworks), 1), false);

'use strict';
// Mod ayarlarını "en hızlı" yapar ve oyunu kasan seçenekleri kapatır. Sadece bilinen anahtarlara dokunur; diğerleri korunur.
const fs = require('fs');
const path = require('path');
const { P } = require('./paths');

// Sodium: en hızlı ayarlar. Bilinmeyen anahtarlar Sodium tarafından yok sayılır.
const SODIUM = {
  quality: { weather_quality: 'FAST', leaves_quality: 'FAST', enable_vignette: false, use_quad_normals_for_shading: false },
  performance: {
    chunk_builder_threads: 0, always_defer_chunk_updates_v2: true, animate_only_visible_textures: true,
    use_entity_culling: true, use_fog_occlusion: true, use_block_face_culling: true, use_no_error_g_l_context: true,
  },
  advanced: { enable_memory_tracing: false, use_advanced_staging_buffers: true, cpu_render_ahead_limit: 3 },
};

function deepMerge(dst, src) {
  for (const [k, v] of Object.entries(src)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) dst[k] = deepMerge(dst[k] && typeof dst[k] === 'object' ? dst[k] : {}, v);
    else dst[k] = v;
  }
  return dst;
}

function writeMerged(file, patch) {
  let cur = {};
  try { cur = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* yok ya da bozuk: baştan */ }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(deepMerge(cur, patch), null, 2));
}

/** Oyunu kasan seçenekler: hızlı grafik, AO, gölge, parçacık, uzak varlıklar. */
const LAG_OPTIONS = {
  graphicsMode: '0',          // hızlı
  ao: 'false',
  entityShadows: 'false',
  particles: '2',             // en az
  biomeBlendRadius: '0',
  entityDistanceScaling: '0.5',
  mipmapLevels: '0',
};

function applyLagOptions() {
  const file = path.join(P.game, 'options.txt');
  let lines = [];
  try { lines = fs.readFileSync(file, 'utf8').split(/\r?\n/); } catch { /* yok */ }
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  for (const [k, v] of Object.entries(LAG_OPTIONS)) {
    const i = lines.findIndex(l => l.startsWith(k + ':'));
    if (i >= 0) lines[i] = `${k}:${v}`; else lines.push(`${k}:${v}`);
  }
  fs.mkdirSync(P.game, { recursive: true });
  fs.writeFileSync(file, lines.join('\n') + '\n');
}

/** settings.autoFast açıksa uygular. Dönen: yapılan işlerin listesi. */
function apply(settings) {
  const done = [];
  if (!settings.autoFast) return done;
  writeMerged(path.join(P.config, 'sodium-options.json'), SODIUM); done.push('Sodium en hızlı');
  applyLagOptions(); done.push('Kasan oyun ayarları kapatıldı');
  return done;
}

module.exports = { apply, applyLagOptions, SODIUM, LAG_OPTIONS };

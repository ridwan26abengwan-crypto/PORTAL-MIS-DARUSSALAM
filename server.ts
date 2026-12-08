import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const PORT = 3000;
const ROOT_DIR = process.cwd();
const PRIMARY_UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');
const FALLBACK_UPLOADS_DIR = path.resolve(os.tmpdir(), 'mis-darussalam-uploads');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');

function resolveWritableUploadsDir(): string {
  for (const dir of [PRIMARY_UPLOADS_DIR, FALLBACK_UPLOADS_DIR]) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch {
      // Try next writable directory
    }
  }
  return FALLBACK_UPLOADS_DIR;
}

const ACTIVE_UPLOADS_DIR = resolveWritableUploadsDir();

const ALLOWED_EXTENSIONS: Record<string, string[]> = {
  '.jpg': ['image/jpeg', 'image/jpg', 'image/pjpeg'],
  '.jpeg': ['image/jpeg', 'image/jpg', 'image/pjpeg'],
  '.png': ['image/png'],
  '.webp': ['image/webp'],
  '.svg': ['image/svg+xml'],
  '.ico': ['image/x-icon', 'image/vnd.microsoft.icon', 'image/ico'],
  '.pdf': ['application/pdf', 'application/octet-stream'],
  '.docx': [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'application/octet-stream',
  ],
  '.xlsx': [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'application/octet-stream',
  ],
};

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

function isSafeSvgBuffer(buffer: Buffer): boolean {
  const text = buffer.toString('utf8');
  if (!/<svg[\s>]/i.test(text)) return false;
  if (/<\s*(script|foreignObject|iframe|object|embed)\b/i.test(text)) return false;
  if (/\son[a-z]+\s*=/i.test(text)) return false;
  if (/javascript\s*:/i.test(text)) return false;
  return true;
}

let cachedCerts: Record<string, string> = {};
let certsFetchedAt = 0;

async function verifyFirebaseBearerToken(authHeader: string | undefined): Promise<{ uid: string; email?: string; email_verified?: boolean } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const headerJson = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as { kid?: string; alg?: string };
    const payloadJson = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      email?: string;
      email_verified?: boolean;
    };

    const configPath = path.resolve(ROOT_DIR, 'firebase-applet-config.json');
    const fbConfig = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId: string };
    const nowSec = Math.floor(Date.now() / 1000);

    if (!payloadJson.sub || !payloadJson.exp || payloadJson.exp < nowSec) return null;
    if (payloadJson.aud !== fbConfig.projectId) return null;
    if (payloadJson.iss !== `https://securetoken.google.com/${fbConfig.projectId}`) return null;
    if (headerJson.alg !== 'RS256' || !headerJson.kid) return null;

    if (Date.now() - certsFetchedAt > 3600_000 || !cachedCerts[headerJson.kid]) {
      const resp = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
      if (!resp.ok) return null;
      cachedCerts = (await resp.json()) as Record<string, string>;
      certsFetchedAt = Date.now();
    }

    const cert = cachedCerts[headerJson.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const signature = Buffer.from(parts[2], 'base64url');
    const valid = verifier.verify(cert, signature);
    if (!valid) return null;

    return {
      uid: payloadJson.sub,
      email: payloadJson.email,
      email_verified: payloadJson.email_verified,
    };
  } catch {
    return null;
  }
}

function getFileTypeCategory(ext: string): 'pdf' | 'docx' | 'xlsx' | 'other' {
  if (ext === '.pdf') return 'pdf';
  if (ext === '.docx') return 'docx';
  if (ext === '.xlsx') return 'xlsx';
  return 'other';
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'mis-darussalam-wanasari' });
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
      ? process.env.APP_URL.replace(/\/$/, '')
      : `${req.protocol}://${req.get('host')}`;
    const routes = ['/', '/profil', '/berita', '/agenda', '/galeri', '/dokumen', '/ppdb'];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
      .map((r) => `  <url><loc>${baseUrl}${r}</loc><changefreq>daily</changefreq><priority>${r === '/' ? '1.0' : '0.8'}</priority></url>`)
      .join('\n')}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  app.post('/api/upload', async (req, res) => {
    try {
      const body = req.body as {
        fileName?: unknown;
        mimeType?: unknown;
        base64Data?: unknown;
        scope?: unknown;
      };

      const scope = body.scope === 'ppdb' ? 'ppdb' : 'admin';
      if (scope === 'admin') {
        const user = await verifyFirebaseBearerToken(req.headers.authorization);
        if (!user || !user.email_verified) {
          res.status(401).json({ error: 'Autentikasi administrator terverifikasi diperlukan untuk mengunggah berkas.' });
          return;
        }
      }

      if (typeof body.fileName !== 'string' || typeof body.base64Data !== 'string' || typeof body.mimeType !== 'string') {
        res.status(400).json({ error: 'Payload unggahan tidak valid.' });
        return;
      }

      const rawExt = path.extname(body.fileName).toLowerCase();
      const allowedMimes = ALLOWED_EXTENSIONS[rawExt];
      if (!allowedMimes) {
        res.status(400).json({ error: 'Tipe berkas tidak diizinkan. Gunakan JPG, PNG, WEBP, SVG, ICO, PDF, DOCX, atau XLSX.' });
        return;
      }

      if (scope === 'ppdb' && !['.jpg', '.jpeg', '.png', '.webp', '.pdf'].includes(rawExt)) {
        res.status(400).json({ error: 'Dokumen PPDB hanya mendukung JPG, PNG, WEBP, atau PDF.' });
        return;
      }

      const normalizedMime = body.mimeType.trim().toLowerCase();
      if (normalizedMime !== '' && !allowedMimes.includes(normalizedMime)) {
        res.status(400).json({ error: 'Format MIME berkas tidak sesuai.' });
        return;
      }

      const cleanBase64 = body.base64Data.includes(',') ? body.base64Data.split(',')[1] : body.base64Data;
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length === 0 || buffer.length > MAX_FILE_BYTES) {
        res.status(400).json({ error: 'Ukuran berkas harus antara 1 byte hingga 5 MB.' });
        return;
      }

      if (rawExt === '.svg' && !isSafeSvgBuffer(buffer)) {
        res.status(400).json({ error: 'Berkas SVG mengandung elemen tidak aman atau format tidak valid.' });
        return;
      }

      const safeBase = path.basename(body.fileName, rawExt).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48) || 'berkas';
      const uniqueName = `${scope}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${rawExt}`;
      const writeDir = resolveWritableUploadsDir();
      const targetPath = path.resolve(writeDir, uniqueName);

      if (!targetPath.startsWith(writeDir + path.sep)) {
        res.status(400).json({ error: 'Path berkas tidak valid.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);

      res.json({
        url: `/uploads/${uniqueName}`,
        fileName: body.fileName.slice(0, 180),
        fileType: getFileTypeCategory(rawExt),
        fileSize: buffer.length,
      });
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ error: 'Gagal memproses unggahan berkas pada server.' });
    }
  });

  app.get('/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    const searchDirs = Array.from(new Set([ACTIVE_UPLOADS_DIR, PRIMARY_UPLOADS_DIR, FALLBACK_UPLOADS_DIR]));
    let resolvedFile: string | null = null;

    for (const dir of searchDirs) {
      const candidate = path.resolve(dir, safeName);
      if (candidate.startsWith(dir + path.sep) && fs.existsSync(candidate)) {
        resolvedFile = candidate;
        break;
      }
    }

    if (!resolvedFile) {
      res.status(404).send('Berkas tidak ditemukan.');
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (safeName.toLowerCase().endsWith('.svg')) {
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
    }
    res.sendFile(resolvedFile);
  });

  app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path === '/api/upload' && err && typeof err === 'object') {
      const errObj = err as { type?: string; status?: number; message?: string };
      if (errObj.type === 'entity.too.large' || errObj.status === 413) {
        res.status(413).json({ error: 'Ukuran berkas terlalu besar untuk diproses server (maksimal 5 MB).' });
        return;
      }
      if (errObj.status === 400) {
        res.status(400).json({ error: 'Format permintaan unggahan tidak valid.' });
        return;
      }
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Portal Resmi MIS Darussalam Wanasari listening on http://localhost:${PORT}`);
  });
}

startServer();

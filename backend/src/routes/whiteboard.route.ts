import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { getDb } from '../config/db';
import { checkAuthentication } from '../middleware/auth';
import {
	getWhiteboardFastifySchema,
	saveWhiteboardFastifySchema,
	uploadImageFastifySchema,
	saveWhiteboardZodSchema,
} from '../schemas/whiteboard.schema';
import { env } from '../config/env';

const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
const ALLOWED_MIMES = ['image/png', 'image/jpeg', 'image/webp'];

export async function whiteboardRoutes(fastify: FastifyInstance) {

	fastify.addHook('preHandler', checkAuthentication);

	// ── GET whiteboard ────────────────────────────────────────────────────────
	fastify.get('/whiteboard', { schema: getWhiteboardFastifySchema }, async (req: FastifyRequest, reply: FastifyReply) => {
		try {
			const db = getDb();
			const board = db.prepare('SELECT state FROM whiteboards WHERE user_id = ?').get(req.user.id) as { state: string } | undefined;
			return reply.status(200).send({ state: board?.state ?? '[]' });
		} catch (error) {
			req.log.error(error, 'Failed to load whiteboard');
			return reply.status(500).send({ error: 'Failed to retrieve whiteboard state' });
		}
	});

	// ── SAVE whiteboard ───────────────────────────────────────────────────────
	fastify.post('/whiteboard/save', { schema: saveWhiteboardFastifySchema }, async (req: FastifyRequest, reply: FastifyReply) => {
		const result = saveWhiteboardZodSchema.safeParse(req.body);
		if (!result.success) {
			return reply.status(400).send({ error: result.error.errors[0].message });
		}

		try {
			const db = getDb();
			db.prepare(`
				INSERT INTO whiteboards (user_id, state, updated_at)
				VALUES (?, ?, CURRENT_TIMESTAMP)
				ON CONFLICT(user_id)
				DO UPDATE SET state = excluded.state, updated_at = CURRENT_TIMESTAMP
			`).run(req.user.id, result.data.state);

			return reply.status(200).send({ message: 'Whiteboard saved successfully!' });
		} catch (error) {
			req.log.error(error, 'Failed to save whiteboard');
			return reply.status(500).send({ error: 'Failed to save whiteboard state' });
		}
	});

	// ── UPLOAD image ──────────────────────────────────────────────────────────
	fastify.post('/upload', { schema: uploadImageFastifySchema }, async (req: FastifyRequest, reply: FastifyReply) => {
		try {
			const data = await req.file();
			if (!data) {
				return reply.status(400).send({ error: 'No image file uploaded' });
			}

			const ext = path.extname(data.filename).toLowerCase();

			// Validate both extension and MIME type
			if (!ALLOWED_EXTENSIONS.includes(ext)) {
				return reply.status(400).send({ error: 'Only PNG, JPEG, and WebP images are allowed' });
			}
			if (!ALLOWED_MIMES.includes(data.mimetype)) {
				return reply.status(400).send({ error: 'Invalid file MIME type' });
			}

			const uniqueFilename = `${crypto.randomUUID()}${ext}`;
			const uploadFolder = path.resolve(env.UPLOAD_DIR);
			const fullPath = path.join(uploadFolder, uniqueFilename);

			await new Promise<void>((resolve, reject) => {
				const writeStream = fs.createWriteStream(fullPath);
				data.file.pipe(writeStream);
				writeStream.on('finish', resolve);
				writeStream.on('error', (err) => {
					// Clean up partial file so it doesn't linger on disk
					fs.unlink(fullPath, () => { });
					reject(err);
				});
			});

			return reply.status(201).send({ url: `/uploads/${uniqueFilename}` });
		} catch (error) {
			req.log.error(error, 'File upload failed');
			return reply.status(500).send({ error: 'File upload failed unexpectedly' });
		}
	});
}

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import path from 'path';
import fs from 'fs';
import { db } from '../config/db';
import { checkAuthentication } from '../middleware/auth';
import {
	getWhiteboardFastifySchema,
	saveWhiteboardFastifySchema,
	uploadImageFastifySchema,
	saveWhiteboardZodSchema
} from '../schemas/whiteboard.schema';

export async function whiteboardRoutes(fastify: FastifyInstance) {

	// Bind authorization checks automatically across all subsequent routes
	fastify.addHook('preHandler', checkAuthentication);

	// =========================================================================
	// 1. GET WHITEBOARD STATE
	// =========================================================================
	fastify.get('/whiteboard', { schema: getWhiteboardFastifySchema }, async (request: FastifyRequest, reply: FastifyReply) => {
		try {
			const activeUserId = request.user.id;
			const board = db.prepare('SELECT state FROM whiteboards WHERE user_id = ?').get(activeUserId) as any;

			if (!board) {
				return reply.status(200).send({ state: "[]" });
			}

			return reply.status(200).send({ state: board.state });
		} catch (error) {
			return reply.status(500).send({ error: 'Failed to retrieve whiteboard state' });
		}
	});

	// =========================================================================
	// 2. SAVE WHITEBOARD STATE
	// =========================================================================
	fastify.post('/whiteboard/save', { schema: saveWhiteboardFastifySchema }, async (request: FastifyRequest, reply: FastifyReply) => {
		// Structural internal programmatic check via Zod parsing logic
		const result = saveWhiteboardZodSchema.safeParse(request.body);

		if (!result.success) {
			const firstError = result.error.errors[0].message;
			return reply.status(400).send({ error: firstError });
		}

		try {
			const activeUserId = request.user.id;
			const { state } = result.data;

			const saveQuery = db.prepare(`
  				INSERT INTO whiteboards (user_id, state, updated_at)
  				VALUES (?, ?, CURRENT_TIMESTAMP)
  				ON CONFLICT(user_id)
  				DO UPDATE SET state = excluded.state, updated_at = CURRENT_TIMESTAMP
			`);

			saveQuery.run(activeUserId, state);
			return reply.status(200).send({ message: 'Whiteboard saved successfully!' });

		} catch (error) {
			return reply.status(500).send({ error: 'Failed to save whiteboard state' });
		}
	});

	// =========================================================================
	// 3. UPLOAD IMAGE
	// =========================================================================
	fastify.post('/upload', { schema: uploadImageFastifySchema }, async (request: FastifyRequest, reply: FastifyReply) => {
		try {
			const data = await request.file();

			if (!data) {
				return reply.status(400).send({ error: 'No image file uploaded' });
			}

			const allowedExtensions = ['.png', '.jpg', '.jpeg', '.webp'];
			const fileExtension = path.extname(data.filename).toLowerCase();

			if (!allowedExtensions.includes(fileExtension)) {
				return reply.status(400).send({ error: 'Only PNG, JPEG, and WebP images are allowed' });
			}

			const uniqueFilename = `${Date.now()}-${Math.round(Math.random() * 1E9)}${fileExtension}`;
			const uploadFolder = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');
			const fullTargetFilePath = path.join(uploadFolder, uniqueFilename);

			// Wait for write stream 'finish' to ensure files are fully written to hardware disk
			await new Promise<void>((resolve, reject) => {
				const writeStream = fs.createWriteStream(fullTargetFilePath);

				data.file.pipe(writeStream);

				writeStream.on('finish', () => resolve());
				writeStream.on('error', (err) => reject(err));
			});

			const filePublicUrl = `/uploads/${uniqueFilename}`;
			return reply.status(201).send({ url: filePublicUrl });

		} catch (error) {
			return reply.status(500).send({ error: 'File upload failed unexpectedly' });
		}
	});
}

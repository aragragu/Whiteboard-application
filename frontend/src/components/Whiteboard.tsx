"use client";

/**
 * Whiteboard — zero canvas-library implementation.
 * Images are uploaded to /api/upload and stored as URLs (not base64).
 */

import React, { useState, useRef, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
	MousePointer2, Hand, ImageIcon, Trash2,
	CloudUpload, Loader2, CheckCircle,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface ImageShape {
	id: string;
	src: string;   // always a URL path e.g. /uploads/uuid.png
	x: number;
	y: number;
	width: number;
	height: number;
	rotation: number;
}

type HandleId =
	| "tl" | "tc" | "tr"
	| "ml" | "mr"
	| "bl" | "bc" | "br"
	| "rotate";

// ─────────────────────────────────────────────────────────────────────────────
// Persistence
// ─────────────────────────────────────────────────────────────────────────────
async function loadShapes(): Promise<ImageShape[]> {
	try {
		const res = await fetch("/api/whiteboard", { credentials: "include" });
		if (res.ok) {
			const data = await res.json();
			return data.state ? JSON.parse(data.state) : [];
		}
	} catch (err) {
		console.error("Failed to load whiteboard:", err);
	}
	try {
		const raw = localStorage.getItem("whiteboard_backup");
		if (raw) return JSON.parse(raw);
	} catch { }
	return [];
}

async function saveShapes(shapes: ImageShape[]): Promise<void> {
	try {
		const res = await fetch("/api/whiteboard/save", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			credentials: "include",
			body: JSON.stringify({ state: JSON.stringify(shapes) }),
		});
		if (!res.ok) {
			const data = await res.json().catch(() => ({}));
			throw new Error(data.error || `Save failed (${res.status})`);
		}
		localStorage.setItem("whiteboard_backup", JSON.stringify(shapes));
	} catch (err: unknown) {
		const message = err instanceof Error ? err.message : 'Failed to save canvas';
		toast.error(message);
		throw err;
	}
}

// ─────────────────────────────────────────────────────────────────────────────
// Math helpers
// ─────────────────────────────────────────────────────────────────────────────
function deg2rad(d: number) { return (d * Math.PI) / 180; }
function rad2deg(r: number) { return (r * 180) / Math.PI; }

function rotatePoint(px: number, py: number, ox: number, oy: number, angleDeg: number) {
	const r = deg2rad(angleDeg);
	const cos = Math.cos(r), sin = Math.sin(r);
	const dx = px - ox, dy = py - oy;
	return { x: ox + dx * cos - dy * sin, y: oy + dx * sin + dy * cos };
}

function clientToWorld(cx: number, cy: number, tx: number, ty: number, scale: number) {
	return { x: (cx - tx) / scale, y: (cy - ty) / scale };
}

// ─────────────────────────────────────────────────────────────────────────────
// Handle definitions
// ─────────────────────────────────────────────────────────────────────────────
const HANDLE_DEFS: Record<HandleId, { nx: number; ny: number; cursor: string }> = {
	tl: { nx: 0, ny: 0, cursor: "nwse-resize" },
	tc: { nx: 0.5, ny: 0, cursor: "ns-resize" },
	tr: { nx: 1, ny: 0, cursor: "nesw-resize" },
	ml: { nx: 0, ny: 0.5, cursor: "ew-resize" },
	mr: { nx: 1, ny: 0.5, cursor: "ew-resize" },
	bl: { nx: 0, ny: 1, cursor: "nesw-resize" },
	bc: { nx: 0.5, ny: 1, cursor: "ns-resize" },
	br: { nx: 1, ny: 1, cursor: "nwse-resize" },
	rotate: { nx: 0.5, ny: -0.15, cursor: "grab" },
};

// ─────────────────────────────────────────────────────────────────────────────
// Whiteboard
// ─────────────────────────────────────────────────────────────────────────────
export default function Whiteboard() {
	const [shapes, setShapes] = useState<ImageShape[]>([]);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [tool, setTool] = useState<"select" | "pan">("select");
	const [zoom, setZoom] = useState(1);
	const [pan, setPan] = useState({ x: 0, y: 0 });
	const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "saved">("idle");
	const [uploading, setUploading] = useState(false);
	const [ready, setReady] = useState(false);

	const containerRef = useRef<HTMLDivElement>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	// Refs so pointer handlers always read fresh values
	const zoomRef = useRef(zoom);
	const panRef = useRef(pan);
	const shapesRef = useRef(shapes);
	const selectedIdRef = useRef(selectedId);
	const toolRef = useRef(tool);
	const spaceHeld = useRef(false);

	useEffect(() => { zoomRef.current = zoom; }, [zoom]);
	useEffect(() => { panRef.current = pan; }, [pan]);
	useEffect(() => { shapesRef.current = shapes; }, [shapes]);
	useEffect(() => { selectedIdRef.current = selectedId; }, [selectedId]);
	useEffect(() => { toolRef.current = tool; }, [tool]);

	const drag = useRef<{
		type: "none" | "pan" | "move" | "resize" | "rotate";
		startClientX: number;
		startClientY: number;
		startPanX?: number;
		startPanY?: number;
		shapeId?: string;
		shapeStartX?: number;
		shapeStartY?: number;
		handle?: HandleId;
		origShape?: ImageShape;
		centerX?: number;
		centerY?: number;
		startAngle?: number;
		startRotation?: number;
	}>({ type: "none", startClientX: 0, startClientY: 0 });

	// ── Load ───────────────────────────────────────────────────────────────────
	useEffect(() => {
		loadShapes().then((s) => { setShapes(s); setReady(true); });
	}, []);

	// ── Auto-save: debounced 2s, only after a real interaction ends ────────────
	const isDirty = useRef(false);
	useEffect(() => {
		if (!ready || !isDirty.current) return;
		const t = setTimeout(() => {
			setSyncStatus("saving");
			saveShapes(shapes)
				.then(() => { setSyncStatus("saved"); setTimeout(() => setSyncStatus("idle"), 2500); })
				.catch(() => setSyncStatus("idle"));
		}, 2000);
		return () => clearTimeout(t);
	}, [shapes, ready]);

	useEffect(() => {
		if (ready) isDirty.current = true;
	}, [shapes, ready]);

	// ── Keyboard ───────────────────────────────────────────────────────────────
	useEffect(() => {
		const onDown = (e: KeyboardEvent) => {
			const tag = (e.target as HTMLElement)?.tagName;
			if (tag === "INPUT" || tag === "TEXTAREA") return;
			if (e.code === "Space") { e.preventDefault(); spaceHeld.current = true; }
			if ((e.key === "Delete" || e.key === "Backspace") && selectedIdRef.current) {
				const id = selectedIdRef.current;
				setShapes((p) => p.filter((s) => s.id !== id));
				setSelectedId(null);
			}
			if (e.key === "Escape") setSelectedId(null);
		};
		const onUp = (e: KeyboardEvent) => {
			if (e.code === "Space") spaceHeld.current = false;
		};
		window.addEventListener("keydown", onDown);
		window.addEventListener("keyup", onUp);
		return () => { window.removeEventListener("keydown", onDown); window.removeEventListener("keyup", onUp); };
	}, []);

	// ── Upload → /api/upload, store URL not base64 ────────────────────────────
	const handleUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;

		const allowed = ["image/png", "image/jpeg", "image/webp"];
		if (!allowed.includes(file.type)) {
			toast.error("Only PNG, JPEG, and WebP images are allowed");
			return;
		}
		if (file.size > 5 * 1024 * 1024) {
			toast.error("Image must be under 5MB");
			return;
		}

		setUploading(true);
		try {
			const formData = new FormData();
			formData.append("file", file);

			const res = await fetch("/api/upload", {
				method: "POST",
				body: formData,
				credentials: "include",
			});
			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Upload failed");

			const src: string = data.url;

			const img = new window.Image();
			img.src = src;
			await new Promise<void>((resolve) => { img.onload = () => resolve(); img.onerror = () => resolve(); });

			const { x: tx, y: ty } = panRef.current;
			const sc = zoomRef.current;
			const el = containerRef.current;
			const cw = el ? el.clientWidth : window.innerWidth;
			const ch = el ? el.clientHeight : window.innerHeight;
			const cx = (cw / 2 - tx) / sc;
			const cy = (ch / 2 - ty) / sc;
			const ratio = Math.min(1, 500 / (img.naturalWidth || 500), 500 / (img.naturalHeight || 500));
			const w = (img.naturalWidth || 400) * ratio;
			const h = (img.naturalHeight || 300) * ratio;

			const id = `img_${Date.now()}`;
			setShapes((p) => [...p, { id, src, x: cx - w / 2, y: cy - h / 2, width: w, height: h, rotation: 0 }]);
			setSelectedId(id);
			setTool("select");
		} catch (err: unknown) {
			toast.error(err instanceof Error ? err.message : "Upload failed");
		} finally {
			setUploading(false);
		}
	}, []);

	// ── Pointer down ───────────────────────────────────────────────────────────
	const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
		if (e.button !== 0) return;
		const target = e.target as HTMLElement;

		// Never intercept toolbar or save button clicks — let them fire normally
		const isToolbarClick = target.closest("[data-toolbar]") !== null;
		if (isToolbarClick) return;

		const shapeEl = target.closest<HTMLElement>("[data-shape-id]");
		const handleEl = target.closest<HTMLElement>("[data-handle-id]");
		const isPan = toolRef.current === "pan" || spaceHeld.current;

		if (isPan || (!shapeEl && !handleEl)) {
			if (!isPan) { setSelectedId(null); return; }
			drag.current = {
				type: "pan", startClientX: e.clientX, startClientY: e.clientY,
				startPanX: panRef.current.x, startPanY: panRef.current.y
			};
			(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
			return;
		}

		e.stopPropagation();

		if (handleEl?.dataset.handleId === "rotate") {
			const shapeId = handleEl.dataset.shapeParent!;
			const shape = shapesRef.current.find((s) => s.id === shapeId)!;
			const cx = shape.x + shape.width / 2;
			const cy = shape.y + shape.height / 2;
			const { x: wx, y: wy } = clientToWorld(e.clientX, e.clientY, panRef.current.x, panRef.current.y, zoomRef.current);
			drag.current = {
				type: "rotate", startClientX: e.clientX, startClientY: e.clientY,
				shapeId, centerX: cx, centerY: cy,
				startAngle: Math.atan2(wy - cy, wx - cx), startRotation: shape.rotation
			};
			(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
			return;
		}

		if (handleEl) {
			const shapeId = handleEl.dataset.shapeParent!;
			const shape = shapesRef.current.find((s) => s.id === shapeId)!;
			drag.current = {
				type: "resize", startClientX: e.clientX, startClientY: e.clientY,
				shapeId, handle: handleEl.dataset.handleId as HandleId, origShape: { ...shape }
			};
			(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
			return;
		}

		if (shapeEl) {
			const shapeId = shapeEl.dataset.shapeId!;
			setSelectedId(shapeId);
			const shape = shapesRef.current.find((s) => s.id === shapeId)!;
			drag.current = {
				type: "move", startClientX: e.clientX, startClientY: e.clientY,
				shapeId, shapeStartX: shape.x, shapeStartY: shape.y
			};
			(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		}
	}, []);

	// ── Pointer move ───────────────────────────────────────────────────────────
	const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
		const d = drag.current;
		if (d.type === "none") return;

		const dx = e.clientX - d.startClientX;
		const dy = e.clientY - d.startClientY;

		if (d.type === "pan") {
			const nx = d.startPanX! + dx, ny = d.startPanY! + dy;
			panRef.current = { x: nx, y: ny };
			setPan({ x: nx, y: ny });
			return;
		}

		const sc = zoomRef.current;

		if (d.type === "move") {
			setShapes((p) => p.map((s) => s.id === d.shapeId
				? { ...s, x: d.shapeStartX! + dx / sc, y: d.shapeStartY! + dy / sc } : s));
			return;
		}

		if (d.type === "rotate") {
			const { x: wx, y: wy } = clientToWorld(e.clientX, e.clientY, panRef.current.x, panRef.current.y, sc);
			const angle = Math.atan2(wy - d.centerY!, wx - d.centerX!);
			let newRot = d.startRotation! + rad2deg(angle - d.startAngle!);
			if (e.shiftKey) newRot = Math.round(newRot / 15) * 15;
			setShapes((p) => p.map((s) => s.id === d.shapeId ? { ...s, rotation: newRot } : s));
			return;
		}

		if (d.type === "resize") {
			const orig = d.origShape!;
			const handle = d.handle!;
			const wdx = dx / sc;
			const wdy = dy / sc;
			const localDx = wdx * Math.cos(deg2rad(-orig.rotation)) - wdy * Math.sin(deg2rad(-orig.rotation));
			const localDy = wdx * Math.sin(deg2rad(-orig.rotation)) + wdy * Math.cos(deg2rad(-orig.rotation));
			let { x, y, width, height } = orig;

			if (handle === "tl" || handle === "tc" || handle === "tr") {
				const newH = Math.max(20, height - localDy);
				const shift = rotatePoint(0, height - newH, 0, 0, orig.rotation);
				x = orig.x + shift.x; y = orig.y + shift.y; height = newH;
			}
			if (handle === "bl" || handle === "bc" || handle === "br") {
				height = Math.max(20, height + localDy);
			}
			if (handle === "tl" || handle === "ml" || handle === "bl") {
				const newW = Math.max(20, width - localDx);
				const shift = rotatePoint(width - newW, 0, 0, 0, orig.rotation);
				x = orig.x + shift.x; y = orig.y + shift.y; width = newW;
			}
			if (handle === "tr" || handle === "mr" || handle === "br") {
				width = Math.max(20, width + localDx);
			}

			setShapes((p) => p.map((s) => s.id === d.shapeId ? { ...s, x, y, width, height } : s));
		}
	}, []);

	// ── Pointer up ─────────────────────────────────────────────────────────────
	const onPointerUp = useCallback(() => {
		drag.current = { type: "none", startClientX: 0, startClientY: 0 };
	}, []);

	// ── Wheel zoom ─────────────────────────────────────────────────────────────
	const onWheel = useCallback((e: WheelEvent) => {
		e.preventDefault();
		const el = containerRef.current;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const mx = e.clientX - rect.left;
		const my = e.clientY - rect.top;
		const old = zoomRef.current;
		const next = Math.min(20, Math.max(0.05, old * (e.deltaY < 0 ? 1.08 : 1 / 1.08)));
		const nx = mx - (mx - panRef.current.x) * (next / old);
		const ny = my - (my - panRef.current.y) * (next / old);
		zoomRef.current = next; panRef.current = { x: nx, y: ny };
		setZoom(next); setPan({ x: nx, y: ny });
	}, []);

	useEffect(() => {
		const el = containerRef.current;
		if (!el) return;
		el.addEventListener("wheel", onWheel, { passive: false });
		return () => el.removeEventListener("wheel", onWheel);
	}, [onWheel]);

	// ── Delete ─────────────────────────────────────────────────────────────────
	const handleDelete = useCallback(() => {
		if (selectedId) {
			setShapes((p) => p.filter((s) => s.id !== selectedId));
			setSelectedId(null);
		} else {
			setShapes([]);
		}
	}, [selectedId]);

	// ── Manual save ────────────────────────────────────────────────────────────
	const handleSave = useCallback(async () => {
		setSyncStatus("saving");
		saveShapes(shapesRef.current)
			.then(() => { setSyncStatus("saved"); setTimeout(() => setSyncStatus("idle"), 2500); })
			.catch(() => setSyncStatus("idle"));
	}, []);

	// ── Render ─────────────────────────────────────────────────────────────────
	const isPan = tool === "pan" || spaceHeld.current;
	const worldTransform = `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`;
	const selectedShape = shapes.find((s) => s.id === selectedId);

	return (
		<div
			ref={containerRef}
			className="absolute inset-0 overflow-hidden bg-slate-100 select-none"
			style={{ cursor: isPan ? "grab" : "default" }}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onPointerCancel={onPointerUp}
		>
			{/* Dot-grid background via CSS — no React re-render on pan */}
			<div
				className="absolute inset-0 pointer-events-none"
				style={{
					backgroundImage: "radial-gradient(circle, #cbd5e1 1px, transparent 1px)",
					backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
					backgroundPosition: `${pan.x % (20 * zoom)}px ${pan.y % (20 * zoom)}px`,
				}}
			/>

			{/* World — all images */}
			<div
				className="absolute top-0 left-0 origin-top-left"
				style={{ transform: worldTransform, willChange: "transform" }}
			>
				{shapes.map((s) => (
					<div
						key={s.id}
						data-shape-id={s.id}
						className="absolute"
						style={{
							left: s.x, top: s.y, width: s.width, height: s.height,
							transform: `rotate(${s.rotation}deg)`,
							transformOrigin: "center center",
							boxShadow: s.id === selectedId ? "0 0 0 2px #3b82f6" : "none",
							borderRadius: 2,
							cursor: isPan ? "inherit" : "move",
						}}
					>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src={s.src} alt="" draggable={false}
							className="w-full h-full object-fill block pointer-events-none" />
					</div>
				))}
			</div>

			{/* Selection handles */}
			{selectedShape && (
				<div
					className="absolute top-0 left-0 origin-top-left pointer-events-none"
					style={{ transform: worldTransform }}
				>
					<div
						className="absolute"
						style={{
							left: selectedShape.x, top: selectedShape.y,
							width: selectedShape.width, height: selectedShape.height,
							transform: `rotate(${selectedShape.rotation}deg)`,
							transformOrigin: "center center",
						}}
					>
						{(Object.keys(HANDLE_DEFS) as HandleId[]).map((hid) => {
							const def = HANDLE_DEFS[hid];
							const isRotate = hid === "rotate";
							return (
								<div
									key={hid}
									data-handle-id={hid}
									data-shape-parent={selectedShape.id}
									className="absolute pointer-events-auto"
									style={{
										left: `${def.nx * 100}%`, top: `${def.ny * 100}%`,
										width: isRotate ? 14 : 10, height: isRotate ? 14 : 10,
										transform: "translate(-50%, -50%)",
										background: isRotate ? "#3b82f6" : "#fff",
										border: "2px solid #3b82f6",
										borderRadius: isRotate ? "50%" : 3,
										cursor: def.cursor, zIndex: 10,
										boxShadow: "0 1px 4px rgba(0,0,0,0.18)",
									}}
								/>
							);
						})}
						{/* Rotation stem */}
						<div
							className="absolute pointer-events-none"
							style={{
								left: "50%", top: 0, width: 2,
								height: `${Math.abs(HANDLE_DEFS.rotate.ny) * 100}%`,
								transform: "translate(-50%, -100%)",
								background: "#3b82f6", opacity: 0.6,
							}}
						/>
					</div>
				</div>
			)}

			{/* Toolbar — data-toolbar prevents pan from swallowing clicks */}
			<div data-toolbar className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-2 py-1.5 bg-white rounded-2xl shadow-lg border border-slate-200">
				<ToolBtn active={tool === "select"} onClick={() => setTool("select")} title="Select">
					<MousePointer2 className="h-4 w-4" />
				</ToolBtn>
				<ToolBtn active={tool === "pan"} onClick={() => setTool("pan")} title="Pan (Space)">
					<Hand className="h-4 w-4" />
				</ToolBtn>
				<div className="w-px h-5 bg-slate-200 mx-0.5" />
				<ToolBtn active={false} onClick={() => !uploading && fileInputRef.current?.click()} title="Upload image">
					{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
				</ToolBtn>
				<ToolBtn active={false} onClick={handleDelete} danger
					title={selectedId ? "Delete selected (Del)" : "Clear all"}>
					<Trash2 className="h-4 w-4" />
				</ToolBtn>
				<input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp"
					className="hidden" onChange={handleUpload} />
			</div>

			{/* Save button — data-toolbar prevents pan from swallowing clicks */}
			<div data-toolbar className="absolute top-4 right-4 z-30">
				<button
					onClick={handleSave}
					className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl border border-slate-200 shadow-sm text-sm hover:bg-slate-50 transition-colors"
				>
					{syncStatus === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
						: syncStatus === "saved" ? <CheckCircle className="h-3.5 w-3.5 text-green-500" />
							: <CloudUpload className="h-3.5 w-3.5" />}
					Save
				</button>
			</div>

			{/* Status bar */}
			<div className="absolute bottom-4 left-4 z-30 bg-white/90 backdrop-blur border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-500">
				{tool === "pan" ? "Pan — drag canvas"
					: selectedId ? "Drag · handles to resize · blue dot to rotate · Shift+rotate snaps 15°"
						: "Click image to select"}
				{" · "}Zoom {Math.round(zoom * 100)}%
			</div>

			{/* Loading overlay */}
			{!ready && (
				<div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-100">
					<Loader2 className="h-6 w-6 text-indigo-500 animate-spin" />
				</div>
			)}
		</div>
	);
}

function ToolBtn({ children, active, onClick, title, danger = false }: {
	children: React.ReactNode; active: boolean;
	onClick: () => void; title?: string; danger?: boolean;
}) {
	return (
		<button onClick={onClick} title={title}
			className={`p-2.5 rounded-xl transition-colors ${active ? "bg-indigo-50 text-indigo-600" :
				danger ? "hover:bg-red-50 hover:text-red-500 text-slate-600" :
					"hover:bg-slate-100 text-slate-600"
				}`}
		>
			{children}
		</button>
	);
}

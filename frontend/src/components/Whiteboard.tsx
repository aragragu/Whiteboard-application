"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Stage, Layer, Rect, Image as KonvaImage, Transformer } from "react-konva";
import {
	MousePointer2,
	Hand,
	Image as ImageIcon,
	Trash2,
	CloudUpload,
	Loader2,
	CheckCircle,
} from "lucide-react";
import useImage from "use-image";
import Konva from "konva";

// --------------------------------------------------------------------------
//  Types
// --------------------------------------------------------------------------
interface ImageShape {
	id: string;
	src: string;
	x: number;
	y: number;
	width: number;
	height: number;
	rotation: number;
	// transient – used only during active resize/rotate to keep state in sync
	scaleX?: number;
	scaleY?: number;
}

// --------------------------------------------------------------------------
//  Persistence (replace with your API)
// --------------------------------------------------------------------------
const loadShapes = async (): Promise<ImageShape[] | null> => {
	try {
		const res = await fetch("/api/whiteboard/load", {
			headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
		});
		if (res.ok) {
			const data = await res.json();
			return data.shapes || [];
		}
	} catch { }
	const backup = localStorage.getItem("whiteboard_backup");
	return backup ? JSON.parse(backup) : null;
};

const saveShapes = async (shapes: ImageShape[]) => {
	try {
		await fetch("/api/whiteboard/save", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${localStorage.getItem("token")}`,
			},
			body: JSON.stringify({ shapes }),
		});
	} catch { }
	localStorage.setItem("whiteboard_backup", JSON.stringify(shapes));
};

// --------------------------------------------------------------------------
//  Transformable Image (per‑image transformer)
// --------------------------------------------------------------------------
const TransformableImage = ({
	shape,
	isSelected,
	onSelect,
	onChange,
	canDrag,
}: {
	shape: ImageShape;
	isSelected: boolean;
	onSelect: () => void;
	onChange: (updates: Partial<ImageShape>) => void;
	canDrag: boolean; // false when panning
}) => {
	const [image] = useImage(shape.src);
	const nodeRef = useRef<Konva.Image>(null);
	const trRef = useRef<Konva.Transformer>(null);

	// Attach transformer when selected and image is loaded
	useEffect(() => {
		if (isSelected && nodeRef.current && trRef.current && image) {
			trRef.current.nodes([nodeRef.current]);
			trRef.current.getLayer()?.batchDraw();
			trRef.current.forceUpdate();
		}
	}, [isSelected, image]);

	// Live sync while dragging/rotating/resizing
	const handleTransform = () => {
		const node = nodeRef.current;
		if (!node) return;
		onChange({
			x: node.x(),
			y: node.y(),
			rotation: node.rotation(),
			scaleX: node.scaleX(),
			scaleY: node.scaleY(),
		});
	};

	// After transform ends, normalise scale to absolute dimensions
	const handleTransformEnd = () => {
		const node = nodeRef.current;
		if (!node) return;
		const scaleX = node.scaleX();
		const scaleY = node.scaleY();
		const newWidth = Math.max(5, node.width() * scaleX);
		const newHeight = Math.max(5, node.height() * scaleY);

		// Apply immediately to avoid visual flicker
		node.scaleX(1);
		node.scaleY(1);
		node.width(newWidth);
		node.height(newHeight);

		onChange({
			x: node.x(),
			y: node.y(),
			rotation: node.rotation(),
			width: newWidth,
			height: newHeight,
			scaleX: 1,
			scaleY: 1,
		});
	};

	const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
		onChange({ x: e.target.x(), y: e.target.y() });
	};

	// Placeholder while image loads – fully interactive
	if (!image) {
		return (
			<Rect
				x={shape.x}
				y={shape.y}
				width={shape.width}
				height={shape.height}
				rotation={shape.rotation}
				fill="#f1f5f9"
				stroke="#cbd5e1"
				strokeWidth={1}
				dash={[4, 4]}
				cornerRadius={4}
				draggable={canDrag}
				onDragEnd={handleDragEnd}
				onClick={(e) => {
					e.cancelBubble = true;
					onSelect();
				}}
				onTap={(e) => {
					e.cancelBubble = true;
					onSelect();
				}}
			/>
		);
	}

	// Use transient scale if present, otherwise 1
	const scaleX = shape.scaleX ?? 1;
	const scaleY = shape.scaleY ?? 1;

	return (
		<>
			<KonvaImage
				ref={nodeRef}
				image={image}
				x={shape.x}
				y={shape.y}
				width={shape.width}
				height={shape.height}
				scaleX={scaleX}
				scaleY={scaleY}
				rotation={shape.rotation}
				draggable={canDrag}
				dragDistance={5}
				onDragEnd={handleDragEnd}
				onTransform={handleTransform}
				onTransformEnd={handleTransformEnd}
				onClick={(e) => {
					e.cancelBubble = true;
					onSelect();
				}}
				onTap={(e) => {
					e.cancelBubble = true;
					onSelect();
				}}
			/>
			{isSelected && (
				<Transformer
					ref={trRef}
					rotateEnabled={true}
					enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]}
					anchorSize={10}
					anchorCornerRadius={5}
					borderStroke="#3b82f6"
					borderStrokeWidth={2}
					anchorStroke="#3b82f6"
					anchorFill="#ffffff"
					boundBoxFunc={(oldBox, newBox) => {
						if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) return oldBox;
						return newBox;
					}}
				/>
			)}
		</>
	);
};

// --------------------------------------------------------------------------
//  Main Whiteboard Component
// --------------------------------------------------------------------------
export default function Whiteboard() {
	const [shapes, setShapes] = useState<ImageShape[]>([]);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "success">("idle");
	const [isLoadingCanvas, setIsLoadingCanvas] = useState(true);
	const [spacePressed, setSpacePressed] = useState(false);
	const [tool, setTool] = useState<"select" | "pan">("select");

	const stageRef = useRef<Konva.Stage>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const isPanning = tool === "pan" || (tool === "select" && spacePressed);

	// Load saved state
	useEffect(() => {
		loadShapes().then((data) => {
			setShapes(data || []);
			setIsLoadingCanvas(false);
		});
	}, []);

	// Auto‑save
	useEffect(() => {
		if (!isLoadingCanvas) saveShapes(shapes);
	}, [shapes, isLoadingCanvas]);

	// Manual save with UI feedback
	const handleManualSave = async () => {
		setSyncStatus("saving");
		await saveShapes(shapes);
		setSyncStatus("success");
		setTimeout(() => setSyncStatus("idle"), 3000);
	};

	// Delete selected / all
	const handleDelete = () => {
		if (selectedId) {
			setShapes((prev) => prev.filter((s) => s.id !== selectedId));
			setSelectedId(null);
		} else {
			setShapes([]);
		}
	};

	// Keyboard shortcuts
	useEffect(() => {
		const handler = (e: KeyboardEvent) => {
			if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
				setShapes((prev) => prev.filter((s) => s.id !== selectedId));
				setSelectedId(null);
			}
		};
		window.addEventListener("keydown", handler);
		return () => window.removeEventListener("keydown", handler);
	}, [selectedId]);

	// Space bar for temporary panning
	useEffect(() => {
		const down = (e: KeyboardEvent) => {
			if (e.code === "Space") {
				e.preventDefault();
				setSpacePressed(true);
			}
		};
		const up = (e: KeyboardEvent) => {
			if (e.code === "Space") {
				e.preventDefault();
				setSpacePressed(false);
			}
		};
		window.addEventListener("keydown", down);
		window.addEventListener("keyup", up);
		return () => {
			window.removeEventListener("keydown", down);
			window.removeEventListener("keyup", up);
		};
	}, []);

	// Deselect when clicking empty area (only in select mode)
	const handleStageMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
		if (isPanning) return;
		if (e.target === e.target.getStage()) {
			setSelectedId(null);
		}
	};

	// Zoom with mouse wheel (adjust camera to zoom towards pointer)
	const handleWheel = useCallback((e: Konva.KonvaEventObject<WheelEvent>) => {
		e.evt.preventDefault();
		const stage = stageRef.current;
		if (!stage) return;

		const oldScale = stage.scaleX();
		const pointer = stage.getPointerPosition();
		if (!pointer) return;

		const mousePointTo = {
			x: (pointer.x - stage.x()) / oldScale,
			y: (pointer.y - stage.y()) / oldScale,
		};

		const zoomFactor = 1.07;
		const newScale = e.evt.deltaY < 0 ? oldScale * zoomFactor : oldScale / zoomFactor;
		if (newScale < 0.1 || newScale > 10) return;

		stage.scaleX(newScale);
		stage.scaleY(newScale);
		stage.x(pointer.x - mousePointTo.x * newScale);
		stage.y(pointer.y - mousePointTo.y * newScale);
		stage.batchDraw();
	}, []);

	// Upload image and place in viewport centre
	const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			const img = new window.Image();
			img.src = reader.result as string;
			img.onload = () => {
				const stage = stageRef.current;
				if (!stage) return;
				const scale = stage.scaleX();
				const centerX = (-stage.x() + stage.width() / 2) / scale;
				const centerY = (-stage.y() + stage.height() / 2) / scale;
				const newId = `img_${Date.now()}`;
				const newImage: ImageShape = {
					id: newId,
					src: reader.result as string,
					x: centerX - img.width / 4,
					y: centerY - img.height / 4,
					width: img.width / 2,
					height: img.height / 2,
					rotation: 0,
				};
				setShapes((prev) => [...prev, newImage]);
				setSelectedId(newId);
				setTool("select");
				e.target.value = "";
			};
		};
		reader.readAsDataURL(file);
	};

	if (isLoadingCanvas) {
		return (
			<div className="w-full h-full flex items-center justify-center bg-slate-50">
				<Loader2 className="h-6 w-6 text-indigo-600 animate-spin" />
			</div>
		);
	}

	return (
		<div className="w-full h-full relative bg-slate-50 overflow-hidden select-none">
			{/* Toolbar */}
			<div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-1.5 p-1.5 bg-white border rounded-2xl z-30 shadow-lg">
				<button
					onClick={() => setTool("select")}
					className={`p-2.5 rounded-xl ${tool === "select" && !spacePressed ? "bg-indigo-50 text-indigo-600" : ""}`}
					title="Select / Move (hold Space to pan)"
				>
					<MousePointer2 className="h-4 w-4" />
				</button>
				<button
					onClick={() => setTool("pan")}
					className={`p-2.5 rounded-xl ${isPanning ? "bg-indigo-50 text-indigo-600" : ""}`}
					title="Pan mode"
				>
					<Hand className="h-4 w-4" />
				</button>
				<div className="w-px h-5 bg-slate-200" />
				<button
					onClick={() => fileInputRef.current?.click()}
					className="p-2.5 rounded-xl"
					title="Upload image"
				>
					<ImageIcon className="h-4 w-4" />
				</button>
				<input
					type="file"
					ref={fileInputRef}
					onChange={handleImageUpload}
					accept="image/*"
					className="hidden"
				/>
				<button onClick={handleDelete} className="p-2.5 rounded-xl" title="Delete selected / Clear all">
					<Trash2 className="h-4 w-4" />
				</button>
			</div>

			{/* Save button */}
			<div className="absolute top-4 right-4 z-30">
				<button
					onClick={handleManualSave}
					className="flex items-center gap-2 bg-white border px-3 py-2 rounded-xl shadow-sm"
				>
					{syncStatus === "saving" ? (
						<Loader2 className="h-3.5 w-3.5 animate-spin" />
					) : syncStatus === "success" ? (
						<CheckCircle className="h-3.5 w-3.5 text-green-500" />
					) : (
						<CloudUpload className="h-3.5 w-3.5" />
					)}
					<span className="text-sm">Save</span>
				</button>
			</div>

			{/* Status bar */}
			<div className="absolute bottom-4 left-4 z-30 bg-white/80 border px-3 py-2 rounded-xl text-xs">
				{isPanning ? "PAN MODE – drag canvas" : "SELECT MODE – click & drag images"}
				{" "}| Zoom: {Math.round(stageRef.current?.scaleX() ?? 1 * 100)}%
				{spacePressed && " | [SPACE] held"}
			</div>

			<Stage
				ref={stageRef}
				width={window.innerWidth}
				height={window.innerHeight - 56}
				draggable={isPanning}
				onMouseDown={handleStageMouseDown}
				onWheel={handleWheel}
				onDragMove={(e) => {
					if (e.target === stageRef.current) {
						// keep React state in sync (for future use)
					}
				}}
			>
				<Layer>
					{shapes.map((s) => (
						<TransformableImage
							key={s.id}
							shape={s}
							isSelected={s.id === selectedId}
							onSelect={() => {
								if (!isPanning) setSelectedId(s.id);
							}}
							onChange={(updates) =>
								setShapes((prev) =>
									prev.map((sh) => (sh.id === s.id ? { ...sh, ...updates } : sh))
								)
							}
							canDrag={!isPanning}
						/>
					))}
				</Layer>
			</Stage>
		</div>
	);
}

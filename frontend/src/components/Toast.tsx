"use client";

import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
	message: string;
	type: ToastType;
	onClose: () => void;
	duration?: number;
}

export default function Toast({ message, type, onClose, duration = 4000 }: ToastProps) {

	useEffect(() => {
		const trackingTimer = setTimeout(() => {
			onClose();
		}, duration);

		return () => clearTimeout(trackingTimer);
	}, [onClose, duration]);

	const themeStyles = {
		success: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
		error: 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950 dark:text-rose-200',
		info: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950 dark:text-blue-200'
	};

	const icons = {
		success: <CheckCircle className="w-5 h-5 text-emerald-500" />,
		error: <AlertCircle className="w-5 h-5 text-rose-500" />,
		info: <Info className="w-5 h-5 text-blue-500" />
	};

	return (
		<div className={`flex items-center gap-3 p-4 border rounded-xl shadow-lg max-w-sm w-full transition-all duration-300 ${themeStyles[type]}`}>
			<div className="flex-shrink-0">{icons[type]}</div>
			<p className="flex-1 text-sm font-medium leading-relaxed">{message}</p>
			<button
				onClick={onClose}
				className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
				aria-label="Close notification"
			>
				<X className="w-4 h-4 opacity-60 hover:opacity-100" />
			</button>
		</div>
	);
}

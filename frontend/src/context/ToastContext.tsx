"use client";

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import Toast, { ToastType } from '../components/Toast';

interface ToastMessage {
	id: string;
	message: string;
	type: ToastType;
}

interface ToastContextProps {
	showToast: (message: string, type: ToastType) => void;
}

const ToastContext = createContext<ToastContextProps | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
	const [toasts, setToasts] = useState<ToastMessage[]>([]);

	const showToast = useCallback((message: string, type: ToastType) => {
		const id = `${Date.now()}-${Math.random()}`;
		setToasts((current) => [...current, { id, message, type }]);
	}, []);

	const removeToast = useCallback((id: string) => {
		setToasts((current) => current.filter((item) => item.id !== id));
	}, []);

	return (
		<ToastContext.Provider value={{ showToast }}>
			{children}
			<div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full">
				{toasts.map((toast) => (
					<Toast
						key={toast.id}
						message={toast.message}
						type={toast.type}
						onClose={() => removeToast(toast.id)}
					/>
				))}
			</div>
		</ToastContext.Provider>
	);
}

export function useToast() {
	const context = useContext(ToastContext);
	if (!context) {
		throw new Error('useToast must be executed deep within a valid ToastProvider block structure.');
	}
	return context;
}

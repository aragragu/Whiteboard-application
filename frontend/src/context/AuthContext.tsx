"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { toast } from 'sonner';

interface User {
	email: string;
}

interface AuthContextType {
	user: User | null;
	isAuthenticated: boolean;
	isLoading: boolean;
	login: (email: string, password: string) => Promise<void>;
	registerUser: (email: string, password: string) => Promise<void>;
	logoutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [isLoading, setIsLoading] = useState<boolean>(true);
	const router = useRouter();
	const currentPath = usePathname();

	const checkAuthStatus = async () => {
		try {
			const response = await fetch(`${API_BASE}/whiteboard`, {
				method: 'GET',
				credentials: 'include',
			});

			if (response.ok) {
				setUser({ email: 'authenticated_user@canvas.me' });
			} else {
				setUser(null);
				if (currentPath === '/dashboard') {
					// Try to extract a backend message if one exists, fallback to safe string
					let errorMessage = 'Authentication check failed';
					try {
						const data = await response.json();
						errorMessage = data.error || errorMessage;
					} catch (_) {
						// Response body might be empty or non-JSON
					}
					toast.error(errorMessage);
					router.push('/login');
				}
			}
		} catch (error: any) {
			setUser(null);
			if (currentPath !== '/') {
				toast.error(error.message || 'Failed to verify session');
			}
		} finally {
			setIsLoading(false);
		}
	};

	useEffect(() => {
		checkAuthStatus();
	}, [currentPath]);

	const login = async (email: string, password: string) => {
		try {
			const response = await fetch(`${API_BASE}/auth/login`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, password }),
				credentials: 'include',
			});

			const data = await response.json();

			if (!response.ok) {
				toast.error(data.error || 'Login verification failed');
				throw new Error(data.error || 'Login verification failed');
			}

			setUser({ email });
			toast.success('Welcome back! Loading canvas dashboard...');
			router.push('/dashboard');
		} catch (error: any) {
			throw error;
		}
	};

	const registerUser = async (email: string, password: string) => {
		try {
			const response = await fetch(`${API_BASE}/auth/register`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, password }),
			});

			const data = await response.json();

			if (!response.ok) {
				toast.error(data.error || 'Registration failed');
				throw new Error(data.error || 'Registration failed');
			}

			toast.success('Account registered successfully! Please log in.');
			router.push('/login');
		} catch (error: any) {
			throw error;
		}
	};

	const logoutUser = async () => {
		try {
			const response = await fetch(`${API_BASE}/auth/logout`, {
				method: 'POST',
				credentials: 'include',
			});

			const data = await response.json();

			if (!response.ok) {
				toast.error(data.error || 'Failed to clear session');
				throw new Error(data.error || 'Failed to clear session');
			}

			setUser(null);
			toast.info('Logged out securely.');
			router.push('/login');
		} catch (error: any) {
			toast.error(error.message || 'Failed to clear session smoothly.');
		}
	};

	return (
		<AuthContext.Provider value={{
			user,
			isAuthenticated: !!user,
			isLoading,
			login,
			registerUser,
			logoutUser
		}}>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error('useAuth must be consumed within a secure AuthProvider block.');
	}
	return context;
}

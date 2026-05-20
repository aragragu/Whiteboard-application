"use client";

import React, {
	createContext, useContext, useState, useEffect,
	useCallback, useMemo, ReactNode,
} from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { toast } from 'sonner';

interface User {
	id: number;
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
	const [isLoading, setIsLoading] = useState(true);
	const router = useRouter();
	const currentPath = usePathname();

	// Check session by calling /api/auth/me — returns real user data
	const checkAuthStatus = useCallback(async () => {
		try {
			const res = await fetch(`${API_BASE}/auth/me`, { credentials: 'include' });
			if (res.ok) {
				const data = await res.json();
				setUser(data.user);
			} else {
				setUser(null);
				if (currentPath === '/dashboard') {
					router.push('/login');
				}
			}
		} catch {
			setUser(null);
		} finally {
			setIsLoading(false);
		}
	}, [currentPath, router]);

	useEffect(() => {
		checkAuthStatus();
	}, [checkAuthStatus]);

	const login = useCallback(async (email: string, password: string) => {
		const res = await fetch(`${API_BASE}/auth/login`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email, password }),
			credentials: 'include',
		});
		const data = await res.json();
		if (!res.ok) {
			toast.error(data.error || 'Login failed');
			throw new Error(data.error);
		}
		// Fetch real user info after login
		await checkAuthStatus();
		toast.success('Welcome back!');
		router.push('/dashboard');
	}, [checkAuthStatus, router]);

	const registerUser = useCallback(async (email: string, password: string) => {
		const res = await fetch(`${API_BASE}/auth/register`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email, password }),
		});
		const data = await res.json();
		if (!res.ok) {
			toast.error(data.error || 'Registration failed');
			throw new Error(data.error);
		}
		toast.success('Account created! Please log in.');
		router.push('/login');
	}, [router]);

	const logoutUser = useCallback(async () => {
		const res = await fetch(`${API_BASE}/auth/logout`, {
			method: 'POST',
			credentials: 'include',
		});
		const data = await res.json();
		if (!res.ok) {
			toast.error(data.error || 'Logout failed');
			return;
		}
		setUser(null);
		toast.info('Logged out.');
		router.push('/login');
	}, [router]);

	// Memoize so consumers only re-render when user or isLoading actually changes
	const value = useMemo(() => ({
		user,
		isAuthenticated: !!user,
		isLoading,
		login,
		registerUser,
		logoutUser,
	}), [user, isLoading, login, registerUser, logoutUser]);

	return (
		<AuthContext.Provider value={value}>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
	return ctx;
}

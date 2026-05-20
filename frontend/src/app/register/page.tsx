"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { registerSchema } from '@/app/utils/validation';
import { UserPlus, Mail, Lock, Loader2 } from 'lucide-react';

export default function RegisterPage() {
	const { registerUser, isAuthenticated, isLoading: authLoading } = useAuth();
	const router = useRouter();
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [errors, setErrors] = useState<{ email?: string; password?: string; confirmPassword?: string }>({});
	const [isSubmitting, setIsSubmitting] = useState(false);

	// 🔐 Redirect if already authenticated (added)
	useEffect(() => {
		if (!authLoading && isAuthenticated) {
			router.push('/dashboard');
		}
	}, [authLoading, isAuthenticated, router]);

	// Show loader while checking auth (added)
	if (authLoading) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-slate-50">
				<Loader2 className="h-6 w-6 text-indigo-600 animate-spin" />
			</div>
		);
	}

	// If authenticated, return null (redirect will happen) (added)
	if (isAuthenticated) return null;

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setErrors({});

		const validation = registerSchema.safeParse({ email, password, confirmPassword });

		if (!validation.success) {
			const fieldErrors: typeof errors = {};
			validation.error.errors.forEach((err) => {
				if (err.path[0]) {
					fieldErrors[err.path[0] as keyof typeof errors] = err.message;
				}
			});
			setErrors(fieldErrors);
			return;
		}

		setIsSubmitting(true);
		try {
			await registerUser(email, password);
		} catch (error) {
			// Handled globally inside context routines
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8 bg-slate-50">
			<div className="w-full max-w-md space-y-8 bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
				<div className="text-center">
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-200">
						<UserPlus className="h-6 w-6" />
					</div>
					<h2 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">Create account</h2>
					<p className="mt-2 text-sm text-slate-600">Join to build and save your custom workspace canvas</p>
				</div>

				<form className="mt-8 space-y-4" onSubmit={handleSubmit}>
					<div>
						<label className="text-sm font-medium text-slate-700 block mb-1">Email Address</label>
						<div className="relative">
							<div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
								<Mail className="h-5 w-5 text-slate-400" />
							</div>
							<input
								type="email"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								autoComplete="new-password"
								className={`block w-full rounded-xl border pl-10 pr-3 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 sm:text-sm ${errors.email ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500'
									}`}
								placeholder="you@example.com"
							/>
						</div>
						{errors.email && <p className="mt-1.5 text-xs text-rose-600 font-medium">{errors.email}</p>}
					</div>

					<div>
						<label className="text-sm font-medium text-slate-700 block mb-1">Password</label>
						<div className="relative">
							<div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
								<Lock className="h-5 w-5 text-slate-400" />
							</div>
							<input
								type="password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								autoComplete="new-password"
								className={`block w-full rounded-xl border pl-10 pr-3 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 sm:text-sm ${errors.password ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500'
									}`}
								placeholder="Min. 6 characters"
							/>
						</div>
						{errors.password && <p className="mt-1.5 text-xs text-rose-600 font-medium">{errors.password}</p>}
					</div>

					<div>
						<label className="text-sm font-medium text-slate-700 block mb-1">Confirm Password</label>
						<div className="relative">
							<div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
								<Lock className="h-5 w-5 text-slate-400" />
							</div>
							<input
								type="password"
								value={confirmPassword}
								onChange={(e) => setConfirmPassword(e.target.value)}
								autoComplete="new-password"
								className={`block w-full rounded-xl border pl-10 pr-3 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 sm:text-sm ${errors.confirmPassword ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500'
									}`}
								placeholder="••••••••"
							/>
						</div>
						{errors.confirmPassword && <p className="mt-1.5 text-xs text-rose-600 font-medium">{errors.confirmPassword}</p>}
					</div>

					<button
						type="submit"
						disabled={isSubmitting}
						className="w-full mt-2 flex justify-center rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 shadow-lg shadow-indigo-100 transition-all disabled:opacity-50"
					>
						{isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Get Started'}
					</button>
				</form>

				<p className="text-center text-sm text-slate-600 mt-4">
					Already have an account?{' '}
					<Link href="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
						Sign in here
					</Link>
				</p>
			</div>
		</div>
	);
}

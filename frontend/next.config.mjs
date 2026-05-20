/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,

	async rewrites() {
		const target = process.env.BACKEND_PROXY_TARGET || 'http://127.0.0.1:3001';
		return [
			{ source: '/api/:path*', destination: `${target}/api/:path*` },
			{ source: '/uploads/:path*', destination: `${target}/uploads/:path*` }, // ← add this
		];
	},
};

export default nextConfig;

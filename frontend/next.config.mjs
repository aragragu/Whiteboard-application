/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,

	async rewrites() {
		// Fallback to localhost:3001 if the env variable is missing for some reason
		const target = process.env.BACKEND_PROXY_TARGET || 'http://127.0.0.1:3001';

		return [
			{
				source: '/api/:path*',
				destination: `${target}/api/:path*`,
			},
		];
	},
};

export default nextConfig;

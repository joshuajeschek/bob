declare namespace NodeJS {
	interface ProcessEnv {
		NODE_ENV: 'development' | 'production';
		readonly DISCORD_TOKEN: string;
		readonly DISCORD_CLIENT_ID: string;
		readonly DISCORD_CLIENT_SECRET: string;
		readonly DATABASE_URL: string;
		readonly BASE_URL: string;
		readonly PORT: string;
		readonly BATTLENET_ID: string;
		readonly BATTLENET_SECRET: string;
		readonly IMAGE_CHANNEL_ID: string;
		readonly OWNERS: string;
	}
}

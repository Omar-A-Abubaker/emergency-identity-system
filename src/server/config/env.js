import 'dotenv/config';

const rawPort = Number(process.env.PORT ?? 3000);

export const env = {
  port: Number.isInteger(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 3000,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
};

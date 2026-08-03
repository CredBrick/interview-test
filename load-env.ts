import dotenv from 'dotenv';
import findConfig from 'find-config';

// Import this FIRST, before any other local module.
// Because import order IS preserved among the hoisted requires, importing this
// module first guarantees the environment is populated before anything reads it.
const envPath = findConfig('.env');

dotenv.config({ path: envPath ? envPath.toString() : undefined });

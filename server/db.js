import mysql from 'mysql2/promise';
import { randomUUID } from 'node:crypto';

const required = ['MYSQL_HOST', 'MYSQL_DATABASE', 'MYSQL_USER', 'MYSQL_PASSWORD'];
for (const name of required) {
  if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`);
}

export const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT || 3306),
  database: process.env.MYSQL_DATABASE,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  decimalNumbers: true,
});

export function createMigrationPool() {
  if (!process.env.MYSQL_MIGRATION_USER || !process.env.MYSQL_MIGRATION_PASSWORD) {
    throw new Error('Set MYSQL_MIGRATION_USER and MYSQL_MIGRATION_PASSWORD for schema migrations.');
  }
  return mysql.createPool({
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT || 3306),
    database: process.env.MYSQL_DATABASE,
    user: process.env.MYSQL_MIGRATION_USER,
    password: process.env.MYSQL_MIGRATION_PASSWORD,
    waitForConnections: true,
    connectionLimit: 2,
    charset: 'utf8mb4',
    decimalNumbers: true,
  });
}

export function id() {
  return randomUUID();
}

export function jsonValue(value, fallback = null) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
}

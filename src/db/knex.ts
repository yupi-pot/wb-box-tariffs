import Knex from 'knex';
import { config } from '../config';

// синглтон подключения к постгресу, инициализирую один раз и переиспользую везде
export const db = Knex({
  client: 'pg',
  connection: {
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
  },
  pool: {
    min: 2,
    max: 10,
  },
});

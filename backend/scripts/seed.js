import 'dotenv/config';
import {initializeStore} from '../src/storage.js';
import {seed} from '../src/seed.js';
await initializeStore();await seed();process.exit(0);

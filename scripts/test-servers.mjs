// Only the isolated illustration proof runs on the development server.
import { createServer, preview } from 'vite';

const local = { host: '127.0.0.1', strictPort: true };
const dev = await createServer({ server: { ...local, port: 4174 } });
await dev.listen();
await preview({ preview: { ...local, port: 4173 } });

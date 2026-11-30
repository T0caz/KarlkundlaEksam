import { createApp } from './app.js';
import { config } from './config.js';

const app = createApp();
app.listen(config.port, () => {
  console.log(`Nautilus töötab: http://localhost:${config.port}  (admin: http://localhost:${config.port}/admin)`);
});

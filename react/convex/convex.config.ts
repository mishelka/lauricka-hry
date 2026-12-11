import { defineApp } from 'convex/server';
import auth from '@convex-dev/auth/convex.config.js';
import password from '@convex-dev/auth/components/password/convex.config.js';
import username from '@convex-dev/auth/components/username/convex.config.js';

const app = defineApp();
app.use(auth);
app.use(password);
app.use(password, { name: "portablePinPassword" });
app.use(username);
export default app;

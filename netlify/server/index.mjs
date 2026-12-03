/**
 * Netlify Server entry point.
 *
 * Netlify imports this file once per server instance. Exporting a Node.js
 * http.Server (without calling listen()) lets Netlify send both normal HTTP
 * requests and WebSocket upgrades to the Express + Socket.IO app.
 *
 * Docs: https://docs.netlify.com/build/server/
 */

// server.js is CommonJS and creates the Express app + HTTP server without
// listening. Netlify owns the port and lifecycle. Importing a CommonJS module
// from ESM gives its module.exports object as the default export.
import serverModule from '../../server.js';

const { server, initializeServices } = serverModule;

// Top-level await completes before the instance receives traffic. If MongoDB
// or the vector store cannot be reached, the instance fails to start loudly
// instead of serving broken requests.
await initializeServices();

export const config = {
  // Only API and Socket.IO traffic goes to the Node server. The React build
  // is served from Netlify's CDN as static files.
  path: ['/api/*', '/socket.io', '/socket.io/*'],

  // Keep one instance so admin edits and the in-memory vector index stay
  // consistent. Remove this cap only if vector search moves to a shared store.
  scale: { max: 1 }
};

export default server;

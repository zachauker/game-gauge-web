import { io, Socket } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

let sharedSocket: Socket | null = null;

/**
 * Returns a shared socket.io client, creating a fresh connection if none
 * exists or the previous one disconnected.
 *
 * `getToken` is called on every (re)connection attempt rather than once —
 * the access token is short-lived (~15min), so a long-running socket that
 * auto-reconnects after a network blip must present whatever token is
 * current at that moment, not the one captured when the socket was built.
 */
export function getSocket(getToken: () => string | null): Socket {
  if (sharedSocket && sharedSocket.connected) return sharedSocket;
  if (sharedSocket) sharedSocket.disconnect();

  sharedSocket = io(SOCKET_URL, {
    auth: (cb) => cb({ token: getToken() }),
    reconnection: true,
  });
  return sharedSocket;
}

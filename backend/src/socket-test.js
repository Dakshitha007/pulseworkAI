import "./config/env.js";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { io as createSocketClient } from "socket.io-client";

const socketUrl = process.env.SOCKET_TEST_URL ||
    `http://localhost:${process.env.PORT || 3000}`;
const token = process.env.SOCKET_TEST_TOKEN;
const timeoutMs = 5000;

if (!token) {
    throw new Error("Set SOCKET_TEST_TOKEN to a valid login JWT before running the test.");
}
if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required to test expired-token rejection.");
}

const connectWithAuth = (auth, extraHeaders) => new Promise((resolve, reject) => {
    const socket = createSocketClient(socketUrl, {
        auth,
        extraHeaders,
        reconnection: false,
        timeout: timeoutMs,
    });
    const timeout = setTimeout(() => {
        socket.disconnect();
        reject(new Error(`Timed out connecting to ${socketUrl}`));
    }, timeoutMs + 1000);

    socket.once("connect", () => {
        clearTimeout(timeout);
        resolve({ socket });
    });
    socket.once("connect_error", (error) => {
        clearTimeout(timeout);
        socket.disconnect();
        resolve({ error });
    });
});

const assertRejected = async (label, auth, expectedError) => {
    const result = await connectWithAuth(auth);
    assert.ok(result.error, `${label} token unexpectedly connected`);
    assert.match(result.error.message, expectedError);
    console.log(`${label} authentication rejected as expected.`);
};

await assertRejected("Missing", {}, /Authentication required/);
await assertRejected("Invalid", { token: "not-a-valid-jwt" }, /Invalid authentication token/);

const expiredToken = jwt.sign(
    {
        userId: "socket-test",
        exp: Math.floor(Date.now() / 1000) - 60,
    },
    process.env.JWT_SECRET
);
await assertRejected(
    "Expired",
    { token: expiredToken },
    /Authentication token expired/
);

const headerConnection = await connectWithAuth(undefined, {
    Authorization: `Bearer ${token}`,
});
assert.ok(
    headerConnection.socket,
    headerConnection.error?.message || "Valid Bearer header failed to connect"
);
headerConnection.socket.disconnect();
console.log("Bearer header authentication passed.");

const connection = await connectWithAuth({ token });
assert.ok(connection.socket, connection.error?.message || "Valid token failed to connect");
const socket = connection.socket;
console.log(`Authenticated to ${socketUrl} as socket ${socket.id}.`);

try {
    const payload = { message: "Socket.IO test message" };
    const receivedMessage = new Promise((resolve, reject) => {
        const timeout = setTimeout(
            () => reject(new Error("Timed out waiting for receive_message")),
            timeoutMs
        );
        socket.once("receive_message", (message) => {
            clearTimeout(timeout);
            resolve(message);
        });
    });

    socket.emit("send_message", payload);
    const response = await receivedMessage;
    assert.deepEqual(response, {
        response: "Message received successfully",
        data: payload,
    });
    console.log("send_message / receive_message passed.");

    const disconnected = new Promise((resolve, reject) => {
        const timeout = setTimeout(
            () => reject(new Error("Timed out waiting for socket disconnection")),
            timeoutMs
        );
        socket.once("disconnect", (reason) => {
            clearTimeout(timeout);
            resolve(reason);
        });
        socket.disconnect();
    });
    console.log(`Client disconnected (${await disconnected}).`);
} finally {
    socket.disconnect();
}
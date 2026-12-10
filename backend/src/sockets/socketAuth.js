import jwt from "jsonwebtoken";

const socketAuth = (socket, next) => {
    const authToken = socket.handshake.auth?.token;
    const authorization = socket.handshake.headers.authorization;
    const bearerToken = typeof authorization === "string" &&
        authorization.startsWith("Bearer ")
        ? authorization.slice("Bearer ".length).trim()
        : undefined;
    const token = authToken ?? bearerToken;

    if (typeof token !== "string" || !token.trim()) {
        return next(new Error("Authentication required"));
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
        return next(new Error("Socket authentication is not configured"));
    }

    try {
        const user = jwt.verify(token, secret);
        if (!user || typeof user !== "object" || !user.userId) {
            return next(new Error("Invalid authentication token"));
        }

        socket.user = user;
        return next();
    } catch (error) {
        const message = error.name === "TokenExpiredError"
            ? "Authentication token expired"
            : "Invalid authentication token";
        return next(new Error(message));
    }
};

export default socketAuth;
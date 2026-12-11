import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const envPath = fileURLToPath(new URL("../../.env", import.meta.url));

try {
    if (!existsSync(envPath)) {
        throw new Error(`Environment file not found: ${envPath}`);
    }

    process.loadEnvFile(envPath);
} catch (err) {
    throw new Error(`Failed to load environment configuration: ${err.message}`, {
        cause: err,
    });
}

import express from "express";
import mongoose from "mongoose";
import "../../config/env.js";
import tasksRouter from "../../routes/tasks.js";
import requireAuth from "../../middlewares/auth.js";
import request from "supertest";
import jwt from "jsonwebtoken";

const app = express();

app.use(express.json());
app.use("/api/tasks", requireAuth, tasksRouter);

process.env.JWT_SECRET = process.env.JWT_SECRET || "task-test-secret";

const owner = "6b0d064d31044292849b0d94";

const token = jwt.sign(
    {
        userId: owner
    },
    process.env.JWT_SECRET
);

beforeAll(async () => {
    await mongoose.connect(
        "mongodb://127.0.0.1:27017/pulse_task_test",
        { serverSelectionTimeoutMS: 5000 }
    );
});

afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

describe("Test task based API calls/paths", () => {

    test("Should create a new task without error", async () => {
        const response = await request(app)
            .post("/api/tasks")
            .set({ Authorization: `Bearer ${token}` })
            .send({
                title: "Task 1 from the test API",
                owner: owner
            });

        expect(response.status).toBe(201);
        expect(response.body.task.title).toBe("Task 1 from the test API");
    });

    test("Should return an error when task title is empty", async () => {
        const response = await request(app)
            .post("/api/tasks")
            .set({ Authorization: `Bearer ${token}` })
            .send({
                title: "",
                owner: owner
            });

        expect(response.status).toBe(400);
    });

    test("Should return an error when task title is missing", async () => {
        const response = await request(app)
            .post("/api/tasks")
            .set({ Authorization: `Bearer ${token}` })
            .send({
                owner: owner
            });

        expect(response.status).toBe(400);
    });

    test("Should return an error when auth header is missing", async () => {
        const response = await request(app)
            .post("/api/tasks")
            .send({
                title: "Task without authentication",
                owner: owner
            });

        expect(response.status).toBe(401);
        expect(response.body).toEqual({
            message: "Login required"
        });
    });

});
import { jest } from "@jest/globals"
import mongoose from "mongoose"
import request from "supertest"
import express from "express"
import { MongoMemoryServer } from "mongodb-memory-server"
import jwt from "jsonwebtoken"
import eventsRouter from "../routes/events.js"
import Event from "../models/Event.js"

const TEST_USER_ID = "507f1f77bcf86cd799439011"
const TEST_JWT_SECRET = "superSecretKey"

const TEST_TOKEN = jwt.sign(
  { id: TEST_USER_ID, userId: TEST_USER_ID },
  TEST_JWT_SECRET
)

let mongoServer
let app

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create()
  const uri = mongoServer.getUri()
  await mongoose.connect(uri, {
    dbName: "test-calendar"
  })

  app = express()
  app.use(express.json())
  app.use("/api/events", eventsRouter)
})

afterAll(async () => {
  await mongoose.connection.dropDatabase()
  await mongoose.connection.close()
  await mongoServer.stop()
})

beforeEach(async () => {
  await Event.deleteMany({})
})

describe("POST /api/events/add", () => {
  test("створює подію з коректними даними", async () => {
    const res = await request(app)
      .post("/api/events/add")
      .set("Authorization", `Bearer ${TEST_TOKEN}`)
      .send({
        title: "Test event",
        description: "Desc",
        date: "2025-01-01",
        time: "10:00",
        category: "work",
        repeat: "none"
      })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty("event")
    expect(res.body.event.title).toBe("Test event")

    const eventsInDb = await Event.find({})
    expect(eventsInDb).toHaveLength(1)
    expect(eventsInDb[0].title).toBe("Test event")
  })

  test("повертає помилку при відсутності обовʼязкових полів", async () => {
    const res = await request(app)
      .post("/api/events/add")
      .set("Authorization", `Bearer ${TEST_TOKEN}`)
      .send({
        description: "No title",
        time: "10:00"
      })

    expect(res.status).toBe(500)
    expect(res.body).toHaveProperty("message")
  })
})

describe("GET /api/events/:yearMonth", () => {
  test("повертає події за вказаний місяць для поточного користувача", async () => {
    await Event.create([
      {
        userId: TEST_USER_ID,
        title: "In month",
        date: "2025-03-10",
        time: "09:00",
        category: "особисте",
        repeat: "none"
      },
      {
        userId: TEST_USER_ID,
        title: "Other month",
        date: "2025-04-01",
        time: "12:00",
        category: "особисте",
        repeat: "none"
      },
      {
        userId: TEST_USER_ID,
        title: "Repeated",
        date: "2025-01-01",
        time: "08:00",
        category: "особисте",
        repeat: "daily"
      }
    ])

    const res = await request(app)
      .get("/api/events/2025-03")
      .set("Authorization", `Bearer ${TEST_TOKEN}`)

    expect(res.status).toBe(200)
    const titles = res.body.map(e => e.title)
    expect(titles).toContain("In month")
    expect(titles).toContain("Repeated")
    expect(titles).not.toContain("Other month")
  })
})

describe("PUT /api/events/:id", () => {
  test("оновлює подію, що належить користувачу", async () => {
    const event = await Event.create({
      userId: TEST_USER_ID,
      title: "Old title",
      date: "2025-02-01",
      time: "10:00",
      category: "особисте",
      repeat: "none"
    })

    const res = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${TEST_TOKEN}`)
      .send({
        title: "New title"
      })

    expect(res.status).toBe(200)
    expect(res.body.title).toBe("New title")

    const updated = await Event.findById(event._id)
    expect(updated.title).toBe("New title")
  })

  test("повертає 404, якщо подію не знайдено", async () => {
    const fakeId = new mongoose.Types.ObjectId()
    const res = await request(app)
      .put(`/api/events/${fakeId}`)
      .set("Authorization", `Bearer ${TEST_TOKEN}`)
      .send({
        title: "Does not matter"
      })

    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty("message")
  })
})

describe("DELETE /api/events/:id", () => {
  test("видаляє існуючу подію", async () => {
    const event = await Event.create({
      userId: TEST_USER_ID,
      title: "To delete",
      date: "2025-02-02",
      time: "11:00",
      category: "особисте",
      repeat: "none"
    })

    const res = await request(app)
      .delete(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${TEST_TOKEN}`)

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty("message")

    const inDb = await Event.findById(event._id)
    expect(inDb).toBeNull()
  })

  test("повертає 404 при видаленні неіснуючої події", async () => {
    const fakeId = new mongoose.Types.ObjectId()
    const res = await request(app)
      .delete(`/api/events/${fakeId}`)
      .set("Authorization", `Bearer ${TEST_TOKEN}`)

    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty("message")
  })
})

describe("POST /api/events/exclude-date", () => {
  test("додає дату до excludeDates для події", async () => {
    const event = await Event.create({
      userId: TEST_USER_ID,
      title: "Repeated",
      date: "2025-01-01",
      time: "08:00",
      category: "особисте",
      repeat: "daily",
      excludeDates: []
    })

    const res = await request(app)
      .post("/api/events/exclude-date")
      .set("Authorization", `Bearer ${TEST_TOKEN}`)
      .send({
        eventId: event._id.toString(),
        excludeDate: "2025-01-10"
      })

    expect(res.status).toBe(200)

    const updated = await Event.findById(event._id)
    expect(updated.excludeDates).toContain("2025-01-10")
  })

  test("повертає 404, якщо подію не знайдено", async () => {
    const fakeId = new mongoose.Types.ObjectId()
    const res = await request(app)
      .post("/api/events/exclude-date")
      .set("Authorization", `Bearer ${TEST_TOKEN}`)
      .send({
        eventId: fakeId.toString(),
        excludeDate: "2025-01-10"
      })

    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty("message")
  })
})

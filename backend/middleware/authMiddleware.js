import jwt from "jsonwebtoken"
import dotenv from "dotenv"

dotenv.config()

const { JWT_SECRET } = process.env

export const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization
  if (!authHeader) {
    return res.status(401).json({ message: "Немає токена" })
  }

  const token = authHeader.split(" ")[1]

  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.userId = decoded.userId || decoded.id
    next()
  } catch (err) {
    return res.status(401).json({ message: "Невірний токен" })
  }
}

import { model, Schema, type InferSchemaType } from 'mongoose'

const userSchema = new Schema(
  {
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
)

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: unknown }
export const User = model('User', userSchema)

export interface PublicUser {
  id: string
  username: string
  email: string
}

export function toPublicUser(user: { _id: unknown; username: string; email: string }): PublicUser {
  return { id: String(user._id), username: user.username, email: user.email }
}

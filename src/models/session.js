import { Schema, model } from 'mongoose';

const sessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true },
    accessToken: { type: String, required: true },
    refreshToken: { type: String, required: true },
    accessTokenValidUntil: { type: Date, requried: true },
    refreshTokenValidUntil: { type: Date, required: true },
  },
  {
    timestamps: true,
  },
);

export const Session = model('Session', sessionSchema);

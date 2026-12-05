import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true, minlength: 3, maxlength: 16 },
    usernameLower: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    authProvider: { type: String, default: "credentials" },
    avatar: { type: String, default: "explorer" }, // mask id used as pixel avatar
  },
  { timestamps: { createdAt: true, updatedAt: true } },
);

UserSchema.methods.toPublic = function toPublic() {
  return { id: String(this._id), username: this.username, avatar: this.avatar, createdAt: this.createdAt };
};

export default mongoose.models.User || mongoose.model("User", UserSchema);

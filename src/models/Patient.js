import mongoose from "mongoose";

const patientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Patient name is required"],
      trim: true,
    },
    age: {
      type: Number,
      required: [true, "Age is required"],
      min: [0, "Age cannot be negative"],
      max: [150, "Age is not valid"],
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
      required: [true, "Gender is required"],
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },
    condition: {
      type: String,
      required: [true, "Patient condition is required"],
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: [true, "Assigned doctor is required"],
    },
  },
  { timestamps: true }
);

// Indexes for fast doctor-to-patient lookups, filtering, pagination, and search
patientSchema.index({ createdAt: -1 });
patientSchema.index({ doctorId: 1, createdAt: -1 });
patientSchema.index({ condition: 1, createdAt: -1 });
patientSchema.index({
  name: "text",
  condition: "text",
  phone: "text",
});

const Patient = mongoose.model("Patient", patientSchema);

export default Patient;

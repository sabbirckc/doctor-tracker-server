import { getDoctorCollection } from "../models/Doctor.js";
import { getPatientCollection } from "../models/Patient.js";
import { AppError } from "../utils/AppError.js";
import { toObjectId } from "../utils/objectId.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildDateRangeFilter(startDate, endDate) {
  const range = {};
  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      start.setUTCHours(0, 0, 0, 0);
      range.$gte = start;
    }
  }
  if (endDate) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      end.setUTCHours(23, 59, 59, 999);
      range.$lte = end;
    }
  }
  return Object.keys(range).length > 0 ? range : null;
}

function formatPatientWithDoctor(doc) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    age: doc.age,
    gender: doc.gender,
    phone: doc.phone,
    condition: doc.condition,
    notes: doc.notes ?? "",
    doctorId: doc.doctorId.toString(),
    doctor: doc.doctor
      ? {
          id: doc.doctor._id.toString(),
          name: doc.doctor.name,
          specialization: doc.doctor.specialization,
          hospital: doc.doctor.hospital,
        }
      : null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function getPatientFilters(req, res) {
  const [conditions, doctors] = await Promise.all([
    getPatientCollection().distinct("condition"),
    getDoctorCollection()
      .find({}, { projection: { name: 1, specialization: 1 } })
      .sort({ name: 1 })
      .toArray(),
  ]);

  res.json({
    success: true,
    conditions: conditions.filter(Boolean).sort(),
    genders: ["Male", "Female", "Other"],
    doctors: doctors.map((doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      specialization: doc.specialization,
    })),
  });
}

export async function listPatients(req, res) {
  const { search, condition, doctorId, gender, startDate, endDate, page, limit } =
    req.validated.query;

  const match = {};

  if (condition) {
    match.condition = condition;
  }

  if (doctorId) {
    match.doctorId = toObjectId(doctorId, "doctor ID");
  }

  if (gender) {
    match.gender = gender;
  }

  const dateFilter = buildDateRangeFilter(startDate, endDate);
  if (dateFilter) {
    match.createdAt = dateFilter;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    match.$or = [
      { name: safeRegex },
      { condition: safeRegex },
      { phone: safeRegex },
    ];
  }

  const skip = (page - 1) * limit;
  const [result] = await getPatientCollection()
    .aggregate([
      { $match: match },
      {
        $facet: {
          total: [{ $count: "count" }],
          docs: [
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: limit },
            {
              $lookup: {
                from: "doctors",
                localField: "doctorId",
                foreignField: "_id",
                as: "doctorInfo",
              },
            },
            {
              $addFields: {
                doctor: { $arrayElemAt: ["$doctorInfo", 0] },
              },
            },
            { $project: { doctorInfo: 0 } },
          ],
        },
      },
    ])
    .toArray();

  const total = result?.total?.[0]?.count ?? 0;
  const docs = result?.docs ?? [];

  res.json({
    success: true,
    patients: docs.map(formatPatientWithDoctor),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function updatePatient(req, res, next) {
  const patientId = toObjectId(req.params.id, "patient ID");
  const updates = { ...req.body, updatedAt: new Date() };

  if (updates.doctorId) {
    const newDoctorId = toObjectId(updates.doctorId, "doctor ID");
    const doctorExists = await getDoctorCollection().findOne(
      { _id: newDoctorId },
      { projection: { _id: 1 } }
    );
    if (!doctorExists) {
      return next(new AppError("Selected doctor not found", 404));
    }
    updates.doctorId = newDoctorId;
  }

  const updated = await getPatientCollection().findOneAndUpdate(
    { _id: patientId },
    { $set: updates },
    { returnDocument: "after" }
  );

  if (!updated) {
    return next(new AppError("Patient not found", 404));
  }

  const doctor = await getDoctorCollection().findOne(
    { _id: updated.doctorId },
    { projection: { name: 1, specialization: 1, hospital: 1 } }
  );

  res.json({
    success: true,
    message: "Patient updated successfully",
    patient: formatPatientWithDoctor({ ...updated, doctor }),
  });
}

export async function deletePatient(req, res, next) {
  const patientId = toObjectId(req.params.id, "patient ID");
  const result = await getPatientCollection().deleteOne({ _id: patientId });

  if (result.deletedCount === 0) {
    return next(new AppError("Patient not found", 404));
  }

  res.json({
    success: true,
    message: "Patient deleted successfully",
  });
}

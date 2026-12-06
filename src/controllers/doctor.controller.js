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

function formatDoctor(doc) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    specialization: doc.specialization,
    hospital: doc.hospital,
    phone: doc.phone,
    email: doc.email,
    patientCount: doc.patientCount ?? 0,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function formatPatient(doc) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    age: doc.age,
    gender: doc.gender,
    phone: doc.phone,
    condition: doc.condition,
    notes: doc.notes ?? "",
    doctorId: doc.doctorId.toString(),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function createDoctor(req, res) {
  const { name, specialization, hospital, phone, email } = req.body;
  const now = new Date();

  const newDoctor = {
    name,
    specialization,
    hospital,
    phone,
    email,
    createdAt: now,
    updatedAt: now,
  };

  const result = await getDoctorCollection().insertOne(newDoctor);

  res.status(201).json({
    success: true,
    message: "Doctor created successfully",
    doctor: formatDoctor({ ...newDoctor, _id: result.insertedId, patientCount: 0 }),
  });
}

export async function getDoctorFilters(req, res) {
  const doctors = getDoctorCollection();
  const [specializations, hospitals] = await Promise.all([
    doctors.distinct("specialization"),
    doctors.distinct("hospital"),
  ]);

  res.json({
    success: true,
    specializations: specializations.filter(Boolean).sort(),
    hospitals: hospitals.filter(Boolean).sort(),
  });
}

export async function listDoctors(req, res) {
  const { search, specialization, hospital, startDate, endDate, page, limit } =
    req.validated.query;

  const match = {};

  if (specialization) {
    match.specialization = specialization;
  }

  if (hospital) {
    match.hospital = hospital;
  }

  const dateFilter = buildDateRangeFilter(startDate, endDate);
  if (dateFilter) {
    match.createdAt = dateFilter;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    match.$or = [
      { name: safeRegex },
      { specialization: safeRegex },
      { hospital: safeRegex },
      { email: safeRegex },
      { phone: safeRegex },
    ];
  }

  const skip = (page - 1) * limit;
  const [result] = await getDoctorCollection()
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
                from: "patients",
                let: { docId: "$_id" },
                pipeline: [
                  { $match: { $expr: { $eq: ["$doctorId", "$$docId"] } } },
                  { $count: "count" },
                ],
                as: "patientStats",
              },
            },
            {
              $addFields: {
                patientCount: {
                  $ifNull: [{ $arrayElemAt: ["$patientStats.count", 0] }, 0],
                },
              },
            },
            { $project: { patientStats: 0 } },
          ],
        },
      },
    ])
    .toArray();

  const total = result?.total?.[0]?.count ?? 0;
  const docs = result?.docs ?? [];

  res.json({
    success: true,
    doctors: docs.map(formatDoctor),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function getDoctorById(req, res, next) {
  const doctorId = toObjectId(req.params.id, "doctor ID");
  const doctor = await getDoctorCollection().findOne({ _id: doctorId });

  if (!doctor) {
    return next(new AppError("Doctor not found", 404));
  }

  const patientCount = await getPatientCollection().countDocuments({
    doctorId,
  });

  res.json({
    success: true,
    doctor: formatDoctor({ ...doctor, patientCount }),
  });
}

export async function getDoctorPatients(req, res, next) {
  const doctorId = toObjectId(req.params.id, "doctor ID");
  const doctor = await getDoctorCollection().findOne({ _id: doctorId });

  if (!doctor) {
    return next(new AppError("Doctor not found", 404));
  }

  const { search, page, limit } = req.validated.query;
  const match = { doctorId };

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    match.$or = [
      { name: safeRegex },
      { condition: safeRegex },
      { phone: safeRegex },
    ];
  }

  const skip = (page - 1) * limit;
  const patientsCollection = getPatientCollection();

  const [total, patients] = await Promise.all([
    patientsCollection.countDocuments(match),
    patientsCollection
      .find(match)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
  ]);

  res.json({
    success: true,
    patients: patients.map(formatPatient),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function addPatientToDoctor(req, res, next) {
  const doctorId = toObjectId(req.params.id, "doctor ID");
  const doctor = await getDoctorCollection().findOne({ _id: doctorId });

  if (!doctor) {
    return next(new AppError("Doctor not found", 404));
  }

  const { name, age, gender, phone, condition, notes } = req.body;
  const now = new Date();

  const newPatient = {
    name,
    age,
    gender,
    phone,
    condition,
    notes: notes || "",
    doctorId,
    createdAt: now,
    updatedAt: now,
  };

  const result = await getPatientCollection().insertOne(newPatient);

  res.status(201).json({
    success: true,
    message: "Patient added successfully",
    patient: formatPatient({ ...newPatient, _id: result.insertedId }),
  });
}

export async function deleteDoctorPatient(req, res, next) {
  const doctorId = toObjectId(req.params.id, "doctor ID");
  const patientId = toObjectId(req.params.patientId, "patient ID");

  const result = await getPatientCollection().deleteOne({
    _id: patientId,
    doctorId,
  });

  if (result.deletedCount === 0) {
    return next(new AppError("Patient not found under this doctor", 404));
  }

  res.json({
    success: true,
    message: "Patient removed from doctor's list",
  });
}

import { getDoctorCollection } from "../models/Doctor.js";
import { getPatientCollection } from "../models/Patient.js";

function buildDateTimeline(days, doctorCountsByDate, patientCountsByDate) {
  const doctorMap = new Map(doctorCountsByDate.map((item) => [item._id, item.count]));
  const patientMap = new Map(patientCountsByDate.map((item) => [item._id, item.count]));

  const timeline = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    timeline.push({
      date: key,
      doctors: doctorMap.get(key) || 0,
      patients: patientMap.get(key) || 0,
    });
  }

  return timeline;
}

export async function getDashboardStats(req, res) {
  const { days } = req.validated.query;

  const sinceDate = new Date();
  sinceDate.setUTCHours(0, 0, 0, 0);
  sinceDate.setUTCDate(sinceDate.getUTCDate() - (days - 1));

  const doctorsCol = getDoctorCollection();
  const patientsCol = getPatientCollection();

  const [
    totalDoctors,
    totalPatients,
    specializations,
    patientsPerDoctor,
    doctorsByDate,
    patientsByDate,
    conditionBreakdown,
    recentDoctors,
    recentPatients,
  ] = await Promise.all([
    doctorsCol.countDocuments(),
    patientsCol.countDocuments(),
    doctorsCol.distinct("specialization"),

    // Patients per doctor (top 10 doctors by patient count)
    doctorsCol
      .aggregate([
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
          $project: {
            id: { $toString: "$_id" },
            name: 1,
            specialization: 1,
            patientCount: {
              $ifNull: [{ $arrayElemAt: ["$patientStats.count", 0] }, 0],
            },
          },
        },
        { $sort: { patientCount: -1, name: 1 } },
        { $limit: 10 },
      ])
      .toArray(),

    // Date-based doctor registrations
    doctorsCol
      .aggregate([
        { $match: { createdAt: { $gte: sinceDate } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .toArray(),

    // Date-based patient registrations
    patientsCol
      .aggregate([
        { $match: { createdAt: { $gte: sinceDate } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .toArray(),

    // Patient condition breakdown (top 8)
    patientsCol
      .aggregate([
        {
          $group: {
            _id: "$condition",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 8 },
        {
          $project: {
            _id: 0,
            condition: "$_id",
            count: 1,
          },
        },
      ])
      .toArray(),

    // Latest 5 doctors
    doctorsCol
      .find({}, { projection: { name: 1, specialization: 1, hospital: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray(),

    // Latest 5 patients with doctor name
    patientsCol
      .aggregate([
        { $sort: { createdAt: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "doctors",
            localField: "doctorId",
            foreignField: "_id",
            as: "doctorInfo",
          },
        },
        {
          $project: {
            id: { $toString: "$_id" },
            name: 1,
            condition: 1,
            age: 1,
            gender: 1,
            createdAt: 1,
            doctorName: {
              $ifNull: [{ $arrayElemAt: ["$doctorInfo.name", 0] }, "Unassigned"],
            },
          },
        },
      ])
      .toArray(),
  ]);

  const avgPatientsPerDoctor =
    totalDoctors > 0 ? Number((totalPatients / totalDoctors).toFixed(1)) : 0;

  const dateStats = buildDateTimeline(days, doctorsByDate, patientsByDate);

  res.json({
    success: true,
    rangeDays: days,
    summary: {
      totalDoctors,
      totalPatients,
      avgPatientsPerDoctor,
      totalSpecializations: specializations.filter(Boolean).length,
    },
    patientsPerDoctor: patientsPerDoctor.map(({ _id, ...rest }) => rest),
    dateStats,
    conditionBreakdown,
    recentDoctors: recentDoctors.map((doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      specialization: doc.specialization,
      hospital: doc.hospital,
      createdAt: doc.createdAt,
    })),
    recentPatients: recentPatients.map(({ _id, ...rest }) => rest),
  });
}
